<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['name', 'manufacturer_id', 'device_model_id', 'serial_number', 'asset_tag', 'notes', 'infrastructure_override'])]
#[Hidden(['image_path'])]
class Device extends Model
{
    protected function casts(): array
    {
        return ['infrastructure_override' => 'boolean'];
    }

    public function isInfrastructure(): bool
    {
        return $this->infrastructure_override ?? $this->model?->isInfrastructure() ?? false;
    }

    public function imageUrl(int $companyId): ?string
    {
        if ($asset = $this->snipeItAsset) {
            $image = $asset->snapshot['image'] ?? null;
            // Snipe-IT writes its own configured address in front of its uploads, which can be an old one:
            // the saved connection has the current one. Images kept on an external storage stay as they are.
            $upload = strstr($image ?? '', '/uploads/');

            // Inside a model «->connection» is the database one, not the relation.
            return $upload ? $asset->sync->getRelationValue('connection')->server_url.$upload : $image;
        }

        return $this->image_path ? route('companies.sites.devices.image', [$companyId, $this->site_id, $this]) : null;
    }

    public function mikrotikSources(): HasMany
    {
        return $this->hasMany(MikrotikSource::class);
    }

    public function mikrotikConnection(): HasOne
    {
        return $this->hasOne(MikrotikConnection::class);
    }

    public function snipeItAsset(): HasOne
    {
        return $this->hasOne(SnipeItAsset::class);
    }

    public function unifiDevice(): HasOne
    {
        return $this->hasOne(UnifiDevice::class);
    }

    public function modelChangeProblem(int $modelId): ?string
    {
        if ($this->mikrotikConnection()->exists() && ! DeviceModel::findOrFail($modelId)->manufacturer->isMikrotik()) {
            return 'Rimuovi esplicitamente la connessione MikroTik prima di cambiare produttore.';
        }
        if ($this->device_model_id === $modelId) {
            return null;
        }
        if (CableEnd::where('device_id', $this->id)->exists()) {
            return 'Il dispositivo ha cavi collegati. Scollegali esplicitamente prima di cambiarne il modello.';
        }
        if ($this->rackItem()->exists()) {
            return 'Rimuovi prima il dispositivo dal rack per cambiarne il modello.';
        }
        if ($this->interfaces()->whereNotNull('connector_id')->exists()) {
            return 'Il dispositivo ha interfacce legate al pannello. Il cambio modello non può conservarne l’identità: mantieni il modello attuale.';
        }

        return null;
    }

    public function rackItem(): HasOne
    {
        return $this->hasOne(RackItem::class);
    }

    /** @return BelongsTo<Site, $this> */
    public function site(): BelongsTo
    {
        return $this->belongsTo(Site::class);
    }

    /** @return BelongsTo<Manufacturer, $this> */
    public function manufacturer(): BelongsTo
    {
        return $this->belongsTo(Manufacturer::class);
    }

    /** @return BelongsTo<DeviceModel, $this> */
    public function model(): BelongsTo
    {
        return $this->belongsTo(DeviceModel::class, 'device_model_id');
    }

    /** @return HasMany<DeviceInterface, $this> */
    public function interfaces(): HasMany
    {
        return $this->hasMany(DeviceInterface::class);
    }

    /** @return HasMany<IpAddress, $this> */
    public function ipAddresses(): HasMany
    {
        return $this->hasMany(IpAddress::class);
    }

    public function addModelInterfaces(DeviceModel $model): void
    {
        self::addModelInterfacesTo([$this->id], $model);
    }

    /**
     * Adds the missing network interfaces of the model to its devices with one read and one insert,
     * instead of a lookup per port of every device.
     *
     * @param  array<int, int>  $deviceIds
     */
    public static function addModelInterfacesTo(array $deviceIds, DeviceModel $model): void
    {
        $connectors = collect($model->connectors())->whereIn('type', ['rj45', 'sfp', 'qsfp'])->pluck('id');
        if ($deviceIds === [] || $connectors->isEmpty()) {
            return;
        }
        $existing = DeviceInterface::query()->toBase()->whereIn('device_id', $deviceIds)->whereIn('connector_id', $connectors)
            ->get(['device_id', 'connector_id'])->mapWithKeys(fn ($row) => [$row->device_id.':'.$row->connector_id => true]);
        $now = now();
        $missing = [];
        foreach ($deviceIds as $deviceId) {
            foreach ($connectors as $connector) {
                if (! isset($existing[$deviceId.':'.$connector])) {
                    $missing[] = ['device_id' => $deviceId, 'connector_id' => $connector, 'kind' => 'physical', 'created_at' => $now, 'updated_at' => $now];
                }
            }
        }
        foreach (array_chunk($missing, 500) as $rows) {
            // An interface added meanwhile by another request is kept, as firstOrCreate did.
            DeviceInterface::insertOrIgnore($rows);
        }
    }
}
