<?php

namespace App\Http\Controllers;

use App\Exceptions\SnipeItException;
use App\Http\Requests\SnipeItRequest;
use App\Models\Company;
use App\Models\SnipeItCompanyLink;
use App\Models\SnipeItConnection;
use App\Models\SnipeItSetting;
use App\Models\SnipeItSync;
use App\Support\SnipeItClient;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SnipeItController extends Controller
{
    public function __construct(private SnipeItClient $client) {}

    public function edit(?Company $company = null): Response
    {
        $global = SnipeItSetting::forCompany(null);
        $setting = $company ? SnipeItSetting::forCompany($company) : $global;
        $connection = $setting->use_global ? $global->connection : $setting->connection;
        $link = $company ? SnipeItCompanyLink::where('company_id', $company->id)->latest('id')->first() : null;
        $affected = $company ? [] : Company::whereNotIn('id', SnipeItSetting::where('use_global', false)->whereNotNull('company_id')->select('company_id'))
            ->orderBy('name')->get(['id', 'name']);
        $sync = $company ? SnipeItSync::current($company) : null;

        return Inertia::render('integrations/snipe-it', [
            'company' => $company?->only('id', 'name'),
            'settings' => [
                'use_global' => $setting->use_global,
                'revision' => $setting->revision,
                'global_revision' => $global->revision,
                'own_connection' => $setting->connection?->summary(),
                'global_connection' => $global->connection?->summary(),
                'connection' => $connection?->summary(),
                'association' => $link ? [
                    ...$link->only('external_company_id', 'external_company_name', 'confirmed_at'),
                    'confirmed' => $connection && $link->connection_id === $connection->id && $link->confirmed_at !== null,
                ] : null,
            ],
            'syncInterval' => $global->sync_interval,
            'affectedCompanies' => $affected,
            'sync' => $sync ? [
                ...$sync->only('id', 'activated_at', 'synced_at', 'error'),
                'active' => $sync->isActive(),
                'counts' => $sync->counts(),
            ] : null,
        ]);
    }

    public function mapping(Company $company): Response
    {
        return $this->edit($company)->with('section', 'fields');
    }

    public function update(SnipeItRequest $request, ?Company $company = null): RedirectResponse
    {
        $data = $request->connectionData();
        $this->locked($request, $company, function ($setting, $global, $companies) use ($data, $company) {
            $previous = $setting->use_global ? $global->connection : $setting->connection;
            $draft = $this->draft($data, $company, $setting, $global);
            if ($draft['changed'] && ! $this->linksVisible($draft, $companies)) {
                throw ValidationException::withMessages(['connection' => SnipeItException::messageFor('missing_company')]);
            }
            $useGlobal = $company !== null && $data['use_global'];
            if (! $useGlobal) {
                // An update always concerns the same installation (another one means removing and recreating the
                // integration): the connection keeps its id, so links, mapping, syncs and imported assets stay attached.
                $connection = $draft['target'] ?? new SnipeItConnection;
                if ($draft['changed']) {
                    $connection->fill([
                        ...$draft['candidate']->only('server_url', 'api_key', 'access_client_id', 'access_client_secret'),
                        'checked_at' => now(), 'check_status' => 'ok',
                    ])->save();
                }
                $setting->connection_id = $connection->id;
                $setting->setRelation('connection', $connection);
            }
            $setting->use_global = $useGlobal;
            $current = $useGlobal ? $global->connection : $setting->connection;
            if ($previous?->id !== $current?->id) {
                $this->suspendLinks($company, $previous?->id);
            }
            $setting->revision++;
            $setting->save();
        }, function ($setting, $global) use ($data, $company) {
            $draft = $this->draft($data, $company, $setting, $global);
            try {
                return $draft['changed'] ? $this->client->verify($draft['candidate']) : null;
            } catch (SnipeItException $exception) {
                throw ValidationException::withMessages(['connection' => $exception->getMessage()]);
            }
        });

        return $this->saved($company, 'Connessione salvata.');
    }

    public function interval(Request $request): RedirectResponse
    {
        $data = $request->validate(['sync_interval' => ['required', 'integer', Rule::in(SnipeItSetting::SYNC_INTERVALS)]]);
        SnipeItSetting::whereKey('global')->update($data);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Frequenza di sincronizzazione salvata.']);

        return back();
    }

    public function destroy(Request $request, ?Company $company = null): RedirectResponse
    {
        $request->validate(['confirm_change' => ['accepted']]);
        $this->locked($request, $company, function ($setting) use ($company) {
            $own = $setting->connection;
            if ($own && (! $company || ! $setting->use_global)) {
                $this->suspendLinks($company, $own->id);
            }
            $setting->connection_id = null;
            $setting->revision++;
            $setting->save();
        });

        return $this->saved($company, 'Connessione rimossa.');
    }

    public function fields(Request $request, ?Company $company = null): JsonResponse
    {
        return $this->locked($request, $company, function ($setting, $global, $fields) {
            $mapping = $this->activeConnection($setting, $global)->mapping();
            foreach ($mapping as $key => $value) {
                if ($value !== null && str_starts_with($value, 'label:')) {
                    $mapping[$key] = collect($fields)->firstWhere('label', substr($value, 6))['value'] ?? $value;
                }
            }

            return response()->json(['fields' => $fields, 'mapping' => $mapping]);
        }, fn ($setting, $global) => $this->availableFields($this->activeConnection($setting, $global)));
    }

    public function mapFields(Request $request, ?Company $company = null): RedirectResponse
    {
        $data = $request->validate([
            'field_mapping' => ['required', 'array:ip,mac,name,description'],
            'field_mapping.ip' => ['required', 'string', 'max:262'],
            'field_mapping.mac' => ['present', 'nullable', 'string', 'max:262'],
            'field_mapping.name' => ['required', 'string', 'max:262'],
            'field_mapping.description' => ['present', 'nullable', 'string', 'max:262'],
        ]);
        $this->locked($request, $company, function ($setting, $global, $fields) use ($data) {
            $connection = $this->activeConnection($setting, $global);
            $available = array_column($fields, 'value');
            $saved = $connection->mapping();
            foreach ($data['field_mapping'] as $key => $value) {
                // An unchanged choice stays saved even if Snipe-IT no longer offers it: the sync then reads it as empty.
                if ($value !== null && $value !== ($saved[$key] ?? null) && ! in_array($value, $available, true)) {
                    throw ValidationException::withMessages(['field_mapping.'.$key => 'Il campo non è disponibile in Snipe-IT. Ricarica l’elenco e scegli un campo.']);
                }
            }
            if (Arr::sortRecursive($connection->mapping()) !== Arr::sortRecursive($data['field_mapping'])) {
                $connection->update(['field_mapping' => $data['field_mapping']]);
                SnipeItSync::where('connection_id', $connection->id)->increment('revision');
            }
            // The mapping belongs to the connection: editing the global one from a company invalidates every page using it.
            if ($setting->use_global && $setting !== $global) {
                $global->revision++;
                $global->save();
            }
            $setting->revision++;
            $setting->save();
        }, fn ($setting, $global) => $this->availableFields($this->activeConnection($setting, $global)));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Mappatura salvata. Sarà usata dalla prossima sincronizzazione.']);

        return $company ? to_route('companies.settings.integrations.snipe-it.mapping', $company)
            : to_route('administration.integrations.snipe-it.edit');
    }

    private function availableFields(SnipeItConnection $connection): array
    {
        try {
            return $this->client->fields($connection);
        } catch (SnipeItException $exception) {
            throw ValidationException::withMessages(['connection' => $exception->getMessage()]);
        }
    }

    public function test(SnipeItRequest $request, ?Company $company = null): JsonResponse
    {
        $data = $request->connectionData();

        return $this->locked($request, $company, function ($setting, $global, $result) use ($data, $company) {
            $draft = $this->draft($data, $company, $setting, $global);
            // The remote check returns the visible companies, or the status of its failure.
            $status = is_string($result) ? $result : ($this->linksVisible($draft, $result) ? 'ok' : 'missing_company');
            $checkedAt = now();
            if (! $draft['changed']) {
                $draft['target']->fill(['checked_at' => $checkedAt, 'check_status' => $status])->save();
            }

            return response()->json([
                'status' => $status, 'message' => SnipeItException::messageFor($status),
                'checked_at' => $checkedAt, 'draft' => $draft['changed'],
            ]);
        }, function ($setting, $global) use ($data, $company) {
            try {
                return $this->client->verify($this->draft($data, $company, $setting, $global)['candidate']);
            } catch (SnipeItException $exception) {
                return $exception->status;
            }
        });
    }

    public function companies(Request $request, Company $company): JsonResponse
    {
        return $this->locked($request, $company, function ($setting, $global, $companies) use ($company) {
            $connection = $this->activeConnection($setting, $global);
            $matches = array_values(array_filter($companies, fn ($item) => mb_strtolower(trim($item['name'])) === mb_strtolower(trim($company->name))));

            return response()->json([
                'companies' => $companies, 'connection_id' => $connection->id,
                'suggested_id' => count($matches) === 1 ? $matches[0]['id'] : null,
            ]);
        }, fn ($setting, $global) => $this->visibleCompanies($this->activeConnection($setting, $global)));
    }

    public function associate(Request $request, Company $company): RedirectResponse
    {
        $data = $request->validate(['connection_id' => ['required', 'integer'], 'external_company_id' => ['required', 'integer', 'min:1']]);
        $this->locked($request, $company, function ($setting, $global, $companies) use ($data, $company) {
            $connection = $this->activeConnection($setting, $global);
            if ($connection->id !== (int) $data['connection_id']) {
                throw ValidationException::withMessages(['connection' => 'La sorgente è cambiata. Ricarica le aziende e riconferma.']);
            }
            $external = collect($companies)->firstWhere('id', $data['external_company_id']);
            if (! $external) {
                throw ValidationException::withMessages(['external_company_id' => 'L’azienda non è visibile con questa connessione. Ricarica l’elenco.']);
            }
            $this->suspendLinks($company, $connection->id);
            SnipeItCompanyLink::create([
                'company_id' => $company->id, 'connection_id' => $connection->id,
                'external_company_id' => $external['id'], 'external_company_name' => $external['name'], 'confirmed_at' => now(),
            ]);
            $setting->revision++;
            $setting->save();
        }, fn ($setting, $global) => $this->visibleCompanies($this->activeConnection($setting, $global)));

        return $this->saved($company, 'Azienda associata.');
    }

    /**
     * Resolves the configuration to verify or save: an unsaved candidate connection, the saved one it updates
     * in place (null when none is saved) and whether it differs from the active configuration.
     */
    private function draft(#[\SensitiveParameter] array $data, ?Company $company, SnipeItSetting $setting, SnipeItSetting $global): array
    {
        if ($company && $data['use_global']) {
            $target = $global->connection ?? throw ValidationException::withMessages(['connection' => 'La connessione globale non è configurata.']);

            return ['candidate' => $target, 'target' => $target, 'changed' => ! $setting->use_global];
        }
        $own = $setting->connection;
        $key = $data['api_key'] ?? null;
        $accessId = $data['access_client_id'] ?? null;
        $accessSecret = $data['access_client_secret'] ?? null;
        if ($accessId === null && $accessSecret !== null) {
            throw ValidationException::withMessages(['access_client_id' => 'Inserisci il Client ID del service token.']);
        }
        // Saved credentials reach a changed address only with explicit consent.
        $consent = ! $own || $own->server_url === $data['server_url'] || ($data['reuse_key'] ?? false);
        if ($key === null && $own && ! $consent) {
            throw ValidationException::withMessages(['api_key' => 'Inserisci la API key o autorizza l’invio di quella salvata al nuovo URL.']);
        }
        $token = $key ?? $own?->api_key ?? throw ValidationException::withMessages(['api_key' => 'Inserisci la API key.']);
        // A saved secret belongs to its client id.
        if ($accessId !== null && $accessSecret === null && $consent && $own?->access_client_id === $accessId) {
            $accessSecret = $own->access_client_secret;
        }
        if ($accessId !== null && $accessSecret === null) {
            throw ValidationException::withMessages(['access_client_secret' => 'Inserisci il Client Secret del service token.']);
        }
        $candidate = new SnipeItConnection([
            'server_url' => $data['server_url'], 'api_key' => $token,
            'access_client_id' => $accessId, 'access_client_secret' => $accessSecret,
        ]);

        return [
            'candidate' => $candidate, 'target' => $own,
            'changed' => $setting->use_global || ! $own || $this->differs($candidate, $own, ['server_url', 'api_key', 'access_client_id', 'access_client_secret']),
        ];
    }

    private function differs(SnipeItConnection $candidate, SnipeItConnection $target, array $attributes): bool
    {
        return array_any($attributes, fn ($attribute) => $candidate->{$attribute} !== $target->{$attribute});
    }

    /** A saved connection keeps its links only while every linked company stays visible to the verified draft. */
    private function linksVisible(array $draft, array $companies): bool
    {
        $target = $draft['target'];
        if (! $target || ! $this->differs($draft['candidate'], $target, ['server_url', 'api_key'])) {
            return true;
        }
        $linked = SnipeItCompanyLink::where('connection_id', $target->id)->whereNotNull('confirmed_at')->pluck('external_company_id');

        return $linked->diff(array_column($companies, 'id'))->isEmpty();
    }

    private function activeConnection(SnipeItSetting $setting, SnipeItSetting $global): SnipeItConnection
    {
        $connection = $setting->use_global ? $global->connection : $setting->connection;
        if (! $connection) {
            throw ValidationException::withMessages(['connection' => 'Configura e salva la connessione prima di associare l’azienda.']);
        }

        return $connection;
    }

    private function visibleCompanies(SnipeItConnection $connection): array
    {
        try {
            return $this->client->companies($connection);
        } catch (SnipeItException $exception) {
            throw ValidationException::withMessages(['connection' => $exception->getMessage()]);
        }
    }

    private function suspendLinks(?Company $company, ?int $connectionId): void
    {
        $query = SnipeItCompanyLink::whereNotNull('confirmed_at');
        if ($company) {
            $query->where('company_id', $company->id);
        } else {
            $query->where('connection_id', $connectionId)->whereIn('company_id', SnipeItSetting::where('use_global', true)->select('company_id'));
        }
        $query->update(['confirmed_at' => null]);
    }

    /**
     * Runs the action under the common lock. A remote call would hold that lock for as long as Snipe-IT takes to
     * answer, so it runs before, on the settings whose revisions the lock then confirms unchanged.
     */
    private function locked(Request $request, ?Company $company, Closure $action, ?Closure $remote = null): mixed
    {
        $data = $request->validate(['revision' => ['required', 'integer', 'min:0'], 'global_revision' => ['required', 'integer', 'min:0']]);
        $current = function (SnipeItSetting $global) use ($data, $company) {
            $setting = $company ? SnipeItSetting::forCompany($company) : $global;
            if ($setting->revision !== (int) $data['revision'] || $global->revision !== (int) $data['global_revision']) {
                // Its own key lets the page offer a reload only when reloading is what fixes the error.
                throw ValidationException::withMessages(['revision' => 'Le impostazioni sono state modificate da un’altra sessione. Ricarica la pagina per continuare.']);
            }

            return $setting;
        };
        $fetched = null;
        if ($remote) {
            $global = SnipeItSetting::forCompany(null);
            $fetched = $remote($current($global), $global);
        }

        return DB::transaction(function () use ($current, $action, $fetched) {
            // A common lock orders global changes, key rotations and company confirmations consistently.
            $global = SnipeItSetting::whereKey('global')->lockForUpdate()->firstOrFail();

            return $action($current($global), $global, $fetched);
        });
    }

    private function saved(?Company $company, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return $company ? to_route('companies.settings.integrations.snipe-it.edit', $company)
            : to_route('administration.integrations.snipe-it.edit');
    }
}
