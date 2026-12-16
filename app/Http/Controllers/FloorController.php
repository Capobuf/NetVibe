<?php

namespace App\Http\Controllers;

use App\Http\Requests\RackRequest;
use App\Models\Company;
use App\Models\DeviceModel;
use App\Models\Floor;
use App\Models\FloorItem;
use App\Models\Manufacturer;
use App\Models\ModelType;
use App\Models\Site;
use App\Models\SnipeItSync;
use App\Support\DeletionImpact;
use App\Support\SnipeItSync as SnipeItSynchronizer;
use App\Support\Topology;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class FloorController extends Controller
{
    public function index(Company $company, Site $site): Response|RedirectResponse
    {
        $floors = $this->floors($site);
        // Open the ground floor, or the closest one to it.
        $first = $floors->sortBy(fn (Floor $floor) => abs($floor->level()) * 2 + ($floor->level() < 0 ? 1 : 0))->first();

        return $first
            ? to_route('companies.sites.floors.show', [$company, $site, $first])
            : $this->render($company, $site, $floors);
    }

    public function show(Company $company, Site $site, Floor $floor, Topology $topology): Response
    {
        return $this->render($company, $site, $this->floors($site), $floor, $topology);
    }

    public function image(Company $company, Site $site, Floor $floor): StreamedResponse
    {
        abort_unless($floor->image_path && Storage::disk('local')->exists($floor->image_path), 404);

        return Storage::disk('local')->response($floor->image_path, null, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-cache']);
    }

    public function store(Request $request, Company $company, Site $site): RedirectResponse
    {
        $data = $request->validate(['floor' => self::codeRules($site)], [], ['floor' => 'piano']);
        $floor = DB::transaction(function () use ($data, $company, $site) {
            Company::query()->lockForUpdate()->findOrFail($company->id);

            return $site->floors()->create(['code' => $data['floor']]);
        }, 3);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Piano creato.']);

        return to_route('companies.sites.floors.show', [$company, $site, $floor]);
    }

    public function update(Request $request, Company $company, Site $site, Floor $floor): RedirectResponse
    {
        $data = $request->validate([
            'floor' => self::codeRules($site, $floor),
            'revision' => ['required', 'integer', 'min:0'],
        ], [], ['floor' => 'piano']);
        DB::transaction(function () use ($data, $company, $site, $floor) {
            Company::query()->lockForUpdate()->findOrFail($company->id);
            $floor = $this->lockFloor($site, $floor, $data['revision']);
            $floor->update(['code' => $data['floor'], 'revision' => $floor->revision + 1]);
        }, 3);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Piano aggiornato.']);

        return to_route('companies.sites.floors.show', [$company, $site, $floor]);
    }

    /** Uploads floor plans, one per page, onto existing floors or onto floors created on the fly. */
    public function plans(Request $request, Company $company, Site $site): RedirectResponse
    {
        $data = $request->validate([
            'pages' => ['required', 'array', 'min:1', 'max:50'],
            'pages.*' => ['array:floor,image'],
            'pages.*.floor' => ['required', 'string', 'max:12', 'regex:'.RackRequest::FLOOR_PATTERN, 'distinct'],
            'pages.*.image' => ['required', 'file', 'image', 'mimes:png,jpg,jpeg', 'max:20480', 'dimensions:min_width=200,min_height=200,max_width=8192,max_height=8192'],
            'positions' => ['nullable', 'in:keep,clear'],
        ], [
            'pages.*.floor.distinct' => 'Ogni piano può ricevere una sola planimetria.',
            'pages.*.floor.regex' => 'Usa PT, P1, P2… oppure P-1, P-2… per i piani interrati.',
            'pages.*.image.max' => 'Ogni planimetria può pesare al massimo 20 MB.',
            'pages.*.image.dimensions' => 'La planimetria deve misurare tra 200 e 8192 pixel per lato.',
        ], ['pages.*.floor' => 'piano', 'pages.*.image' => 'planimetria', 'positions' => 'posizioni']);
        $stored = [];
        try {
            foreach ($request->file('pages') as $index => $page) {
                $size = getimagesize($page['image']->getRealPath());
                $path = $page['image']->store('floors', 'local');
                if (! $size || ! $path) {
                    throw new \RuntimeException('Impossibile salvare la planimetria.');
                }
                $stored[] = ['floor' => $data['pages'][$index]['floor'], 'path' => $path, 'width' => $size[0], 'height' => $size[1]];
            }
            [$first, $previous] = DB::transaction(function () use ($data, $company, $site, $stored) {
                Company::query()->lockForUpdate()->findOrFail($company->id);
                $previous = [];
                $floors = [];
                foreach ($stored as $page) {
                    $floor = $site->floors()->lockForUpdate()->firstWhere('code', $page['floor']) ?? $site->floors()->create(['code' => $page['floor']]);
                    // Positions and crop are fractions of the image: they stay valid only for the same proportions.
                    $sameShape = $floor->image_path && abs(($page['width'] / $page['height']) / ($floor->image_width / $floor->image_height) - 1) <= 0.01;
                    if ($floor->image_path && $floor->items()->exists()) {
                        if (! $sameShape && ! ($data['positions'] ?? null)) {
                            throw ValidationException::withMessages(['positions' => "La nuova planimetria del piano {$floor->code} ha proporzioni diverse. Scegli se mantenere o rimuovere le posizioni."]);
                        }
                        if (! $sameShape && $data['positions'] === 'clear') {
                            $floor->items()->delete();
                        }
                    }
                    $previous[] = $floor->image_path;
                    $floor->forceFill([
                        // The same drawing at another resolution keeps its crop; the scale follows the pixels.
                        ...($sameShape ? ['scale' => $floor->scale ? $floor->scale * $page['width'] / $floor->image_width : null]
                            : ['crop_x' => null, 'crop_y' => null, 'crop_width' => null, 'crop_height' => null, 'scale' => null]),
                        'image_path' => $page['path'], 'image_width' => $page['width'], 'image_height' => $page['height'], 'revision' => $floor->revision + 1,
                    ])->save();
                    $floors[] = $floor;
                }

                return [$floors[0], $previous];
            }, 3);
        } catch (UniqueConstraintViolationException) {
            Storage::disk('local')->delete(array_column($stored, 'path'));
            throw ValidationException::withMessages(['pages' => 'Un piano è stato creato nel frattempo. Ricarica la pagina prima di riprovare.']);
        } catch (Throwable $error) {
            Storage::disk('local')->delete(array_column($stored, 'path'));
            throw $error;
        }
        Storage::disk('local')->delete(array_filter($previous));
        Inertia::flash('toast', ['type' => 'success', 'message' => count($stored) === 1 ? 'Planimetria caricata.' : count($stored).' planimetrie caricate.']);

        // After a first upload the operator goes straight to placing elements.
        return to_route('companies.sites.floors.show', [$company, $site, $first, ...($previous[0] ? [] : ['edit' => 1])]);
    }

    public function layout(Request $request, Company $company, Site $site, Floor $floor): RedirectResponse
    {
        $data = $request->validate([
            'revision' => ['required', 'integer', 'min:0'],
            'items' => ['present', 'array', 'max:2000'],
            'items.*' => ['array:device_id,rack_id,x,y,hidden,locked,width,height'],
            'items.*.device_id' => ['nullable', 'integer', 'min:1', 'required_without:items.*.rack_id', 'prohibits:items.*.rack_id'],
            'items.*.rack_id' => ['nullable', 'integer', 'min:1'],
            'items.*.x' => ['required', 'numeric', 'between:0,1'],
            'items.*.y' => ['required', 'numeric', 'between:0,1'],
            'items.*.hidden' => ['sometimes', 'boolean'],
            'items.*.locked' => ['sometimes', 'boolean'],
            'items.*.width' => ['nullable', 'numeric', 'between:0.1,500', 'required_with:items.*.height'],
            'items.*.height' => ['nullable', 'numeric', 'between:0.1,500', 'required_with:items.*.width'],
            'crop' => ['sometimes', 'nullable', 'array:x,y,width,height'],
            'crop.x' => ['required_with:crop', 'numeric', 'between:0,1'],
            'crop.y' => ['required_with:crop', 'numeric', 'between:0,1'],
            'crop.width' => ['required_with:crop', 'numeric', 'between:0.05,1'],
            'crop.height' => ['required_with:crop', 'numeric', 'between:0.05,1'],
            'scale' => ['sometimes', 'nullable', 'numeric', 'gt:0', 'max:100000'],
        ], [], ['items' => 'posizioni', 'items.*.width' => 'larghezza', 'items.*.height' => 'profondità', 'crop' => 'ritaglio', 'scale' => 'scala']);
        $crop = $data['crop'] ?? null;
        if ($crop && ($crop['x'] + $crop['width'] > 1.0001 || $crop['y'] + $crop['height'] > 1.0001)) {
            throw ValidationException::withMessages(['crop' => 'Il ritaglio deve restare dentro la planimetria.']);
        }
        $items = collect($data['items'])->map(fn ($item) => [
            'device_id' => $item['device_id'] ?? null, 'rack_id' => $item['rack_id'] ?? null,
            'x' => (float) $item['x'], 'y' => (float) $item['y'],
            'hidden' => (bool) ($item['hidden'] ?? false), 'locked' => (bool) ($item['locked'] ?? false),
            'width' => isset($item['width']) ? (float) $item['width'] : null, 'height' => isset($item['height']) ? (float) $item['height'] : null,
        ]);
        if ($items->pluck('device_id')->filter()->duplicates()->isNotEmpty() || $items->pluck('rack_id')->filter()->duplicates()->isNotEmpty()) {
            throw ValidationException::withMessages(['items' => 'Ogni elemento può avere una sola posizione sul piano.']);
        }
        try {
            DB::transaction(function () use ($data, $items, $crop, $company, $site, $floor) {
                Company::query()->lockForUpdate()->findOrFail($company->id);
                $floor = $this->lockFloor($site, $floor, $data['revision']);
                if (! $floor->image_path && $items->isNotEmpty()) {
                    throw ValidationException::withMessages(['items' => 'Carica la planimetria del piano prima di posizionare gli elementi.']);
                }
                $devices = $items->pluck('device_id')->filter()->values();
                $racks = $items->pluck('rack_id')->filter()->values();
                // Positions may only reference this site's inventory.
                if ($site->devices()->whereKey($devices)->sharedLock()->count() !== $devices->count()
                    || $site->racks()->whereKey($racks)->sharedLock()->count() !== $racks->count()) {
                    throw ValidationException::withMessages(['items' => 'Alcuni elementi non esistono più nella sede. Ricarica il piano prima di salvare.']);
                }
                if (array_key_exists('crop', $data)) {
                    $floor->forceFill(['crop_x' => $crop['x'] ?? null, 'crop_y' => $crop['y'] ?? null,
                        'crop_width' => $crop['width'] ?? null, 'crop_height' => $crop['height'] ?? null]);
                }
                if (array_key_exists('scale', $data)) {
                    $floor->forceFill(['scale' => $data['scale']]);
                }
                // Footprints are real sizes: without a scale they cannot be drawn.
                if (! $floor->scale && $items->whereNotNull('width')->isNotEmpty()) {
                    throw ValidationException::withMessages(['scale' => 'Imposta la scala del piano prima di disegnare gli ingombri.']);
                }
                // The order of the list is the stacking order: later items are drawn above.
                $floor->items()->delete();
                $floor->items()->createMany($items->all());
                $floor->forceFill(['revision' => $floor->revision + 1])->save();
            }, 3);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['items' => 'Un elemento è già posizionato su questo piano. Ricarica la pagina prima di riprovare.']);
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Posizioni salvate.']);

        return to_route('companies.sites.floors.show', [$company, $site, $floor]);
    }

    /** Deletes the devices created while editing a floor, when the technician discards that edit with them. */
    public function discardDevices(Request $request, Company $company, Site $site): RedirectResponse
    {
        $ids = $request->validate(['devices' => ['required', 'array', 'max:100'], 'devices.*' => ['integer', 'distinct']])['devices'];
        $count = DB::transaction(function () use ($company, $site, $ids) {
            $devices = $site->devices()->whereKey($ids)->orderBy('id')->get();
            foreach ($devices as $device) {
                $impact = DeletionImpact::device($company, $site, $device);
                // Anything documented on it since its creation is deleted only from its own page, after reading the impact.
                if ($impact['cables'] || $impact['rack_item'] || $impact['ips'] || FloorItem::where('device_id', $device->id)->exists()) {
                    throw ValidationException::withMessages(['devices' => "«{$device->name}» ha già cavi, IP o una posizione salvata: eliminalo dalla sua scheda."]);
                }
            }
            DeletionImpact::deleteDevices($devices->modelKeys());

            return $devices->count();
        }, 3);
        Inertia::flash('toast', ['type' => 'success', 'message' => $count === 1 ? 'Dispositivo creato eliminato.' : "{$count} dispositivi creati eliminati."]);

        return back();
    }

    public function destroy(Request $request, Company $company, Site $site, Floor $floor): RedirectResponse
    {
        $request->validate(['confirmed' => ['accepted'], 'revision' => ['required', 'integer', 'min:0']]);
        DB::transaction(function () use ($request, $company, $site, $floor) {
            Company::query()->lockForUpdate()->findOrFail($company->id);
            $floor = $this->lockFloor($site, $floor, $request->integer('revision'));
            $floor->delete();
            if ($floor->image_path) {
                DB::afterCommit(fn () => Storage::disk('local')->delete($floor->image_path));
            }
        }, 3);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Piano eliminato.']);

        return to_route('companies.sites.floors.index', [$company, $site]);
    }

    private function render(Company $company, Site $site, $floors, ?Floor $floor = null, ?Topology $topology = null): Response
    {
        // Same access as the import on the device list.
        $snipeIt = request()->user()->is_superadmin ? SnipeItSync::current($company) : null;
        $snipeIt = $snipeIt?->isActive() ? $snipeIt : null;

        return Inertia::render('floors/show', [
            'company' => $company->only('id', 'name'), 'site' => $site->only('id', 'name'),
            'editing' => request()->boolean('edit'),
            // Opened from another floor's links: the element to select, and whether its links stay drawn.
            'select' => request()->string('select')->value() ?: null,
            'showLinks' => request()->boolean('links'),
            // Same documented cables and observations as the topology, hidden models included: the floor plan has its own visibility.
            'links' => $floor?->image_path && $topology ? Inertia::defer(fn () => self::links($topology->forSite($site, true))) : null,
            'floors' => $floors->map(fn (Floor $item) => [
                ...$item->only('id', 'code'), 'items_count' => $item->items_count,
                'image' => $item->image_path ? ['width' => $item->image_width, 'height' => $item->image_height] : null,
            ])->values(),
            'floor' => $floor ? [
                ...$floor->only('id', 'code', 'revision', 'scale'),
                'crop' => $floor->crop(),
                'image' => $floor->image_path ? [
                    // The stored file name changes with every upload, so the URL busts cached copies.
                    'url' => route('companies.sites.floors.image', [$company, $site, $floor, 'v' => substr(md5($floor->image_path), 0, 8)]),
                    'width' => $floor->image_width, 'height' => $floor->image_height,
                ] : null,
                'items' => $floor->items()->orderBy('id')->get(['device_id', 'rack_id', 'x', 'y', 'hidden', 'locked', 'width', 'height']),
            ] : null,
            // Positions on the site's other floors, to show where an element already is.
            'elsewhere' => FloorItem::query()->join('floors', 'floors.id', '=', 'floor_items.floor_id')
                ->where('floors.site_id', $site->id)->when($floor, fn ($query) => $query->where('floors.id', '!=', $floor->id))
                ->get(['floor_items.device_id', 'floor_items.rack_id', 'floors.code as floor']),
            'devices' => $site->devices()->with(['model:id,name,model_type_id', 'model.modelType:id,name', 'manufacturer:id,name', 'ipAddresses:id,device_id,address', 'rackItem.rack:id,name'])
                ->orderBy('name')->get()->map(fn ($device) => [
                    ...$device->only('id', 'name'),
                    'model_id' => $device->device_model_id, 'type' => $device->model?->modelType?->name,
                    'model' => $device->model?->name, 'manufacturer' => $device->manufacturer?->name,
                    'ips' => $device->ipAddresses->sortBy('address')->map(fn ($ip) => long2ip($ip->address))->values(),
                    'rack' => $device->rackItem?->rack?->only('id', 'name'),
                ]),
            'racks' => $site->racks()->withCount(['items as devices_count' => fn ($query) => $query->whereNotNull('device_id')])
                ->orderBy('name')->get(['id', 'name', 'floor', 'height_u']),
            // What new elements are made of: catalog models, and what a new model needs.
            'models' => fn () => DeviceModel::query()->with(['manufacturer:id,name', 'modelType:id,name'])->orderBy('name')
                ->get(['id', 'name', 'manufacturer_id', 'model_type_id'])->map(fn ($model) => [
                    ...$model->only('id', 'name'), 'manufacturer' => $model->manufacturer->only('id', 'name'),
                    'model_type' => $model->modelType?->only('id', 'name'),
                ]),
            'manufacturers' => fn () => Manufacturer::query()->orderBy('name')->get(['id', 'name']),
            'types' => fn () => ModelType::query()->orderBy('name')->get(['id', 'name', 'is_infrastructure', 'show_in_topology']),
            'snipeIt' => $snipeIt !== null,
            'snipeItImport' => Inertia::optional(fn () => $snipeIt ? app(SnipeItSynchronizer::class)->importList($snipeIt) : null),
        ]);
    }

    private static function links(array $topology): array
    {
        $nodes = collect($topology['nodes']);

        return [
            'edges' => $topology['edges'],
            // Neighbors that integrations report but the inventory does not hold.
            'neighbors' => (object) $nodes->whereNull('device_id')->pluck('label', 'id')->all(),
            'observed' => (object) $nodes->whereNotNull('device_id')->filter(fn ($node) => $node['observed'])
                ->mapWithKeys(fn ($node) => [$node['device_id'] => $node['observed']])->all(),
        ];
    }

    private function floors(Site $site)
    {
        return $site->floors()->withCount('items')->get()->sortBy(fn (Floor $floor) => $floor->level())->values();
    }

    private function lockFloor(Site $site, Floor $floor, int $revision): Floor
    {
        $floor = $site->floors()->lockForUpdate()->findOrFail($floor->id);
        if ($floor->revision !== $revision) {
            throw ValidationException::withMessages(['revision' => 'Il piano è cambiato. Ricarica la pagina e verifica le posizioni prima di riprovare.']);
        }

        return $floor;
    }

    private static function codeRules(Site $site, ?Floor $ignore = null): array
    {
        return ['required', 'string', 'max:12', 'regex:'.RackRequest::FLOOR_PATTERN,
            Rule::unique('floors', 'code')->where('site_id', $site->id)->ignore($ignore?->id)];
    }
}
