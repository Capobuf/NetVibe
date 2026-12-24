<?php

namespace App\Models;

use App\Support\IpamEvidence;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['unifi_site_id', 'site_id', 'kind', 'source_key', 'state', 'data', 'anchor', 'address', 'vlan_id', 'subnet_id', 'ip_address_id', 'linked', 'problem', 'decision', 'edit_mode', 'expected', 'matched_at', 'seen_at', 'present_at'])]
class UnifiObservation extends Model
{
    // Problems that also decide which action is offered: compare these constants, never the text.
    public const VLAN_NAME_DIFFERS = 'Nome VLAN diverso dalla fonte.';

    public const SUBNET_VLAN_DIFFERS = 'VLAN documentata diversa dalla fonte.';

    protected function casts(): array
    {
        return ['data' => 'array', 'anchor' => 'array', 'expected' => 'array', 'matched_at' => 'datetime', 'address' => 'integer', 'linked' => 'boolean', 'seen_at' => 'datetime', 'present_at' => 'datetime'];
    }

    public function unifiSite(): BelongsTo
    {
        return $this->belongsTo(UnifiSite::class);
    }

    public function vlan(): BelongsTo
    {
        return $this->belongsTo(Vlan::class);
    }

    public function subnet(): BelongsTo
    {
        return $this->belongsTo(Subnet::class);
    }

    public static function forSite(int $siteId): Builder
    {
        return static::query()->where('site_id', $siteId)->whereHas('unifiSite', fn ($query) => $query->where('site_id', $siteId));
    }

    /** Same occupation rule as MikrotikSource::blocking(): networks and reservations are configuration, clients and devices observations. */
    public static function blocking(int $siteId): Builder
    {
        return static::forSite($siteId)->whereNotNull('address')
            ->whereHas('unifiSite', fn ($query) => $query->whereNotNull('inventory_activated_at'))
            ->where(fn ($query) => $query->where('present_at', '>=', IpamEvidence::cutoff($siteId))
                ->orWhere(fn ($query) => $query->where('state', '!=', 'missing')
                    ->where(fn ($query) => $query->whereIn('kind', ['network', 'reservation'])
                        ->orWhereDoesntHave('unifiSite', fn ($query) => $query->where('available', true)->where('sync_status', 'ok')
                            ->whereHas('unifiConnection', fn ($connection) => $connection->where('enabled', true)->where('check_status', 'ok'))))));
    }

    public function stale(): bool
    {
        return $this->state !== 'current' || ! $this->readable();
    }

    private function readable(): bool
    {
        return $this->unifiSite?->inventory_activated_at && $this->unifiSite->available && $this->unifiSite->sync_status === 'ok'
            && $this->unifiSite->unifiConnection?->enabled && $this->unifiSite->unifiConnection->check_status === 'ok';
    }

    public function display(): array
    {
        return [
            ...$this->only('id', 'kind', 'state', 'data', 'seen_at', 'present_at', 'problem', 'vlan_id', 'subnet_id', 'ip_address_id', 'decision', 'edit_mode', 'matched_at'),
            'local_values' => ['vlan_tag' => $this->vlan?->tag, 'vlan_name' => $this->vlan?->name, 'subnet_vlan_tag' => $this->subnet?->vlan?->tag],
            'source' => 'UniFi · '.$this->unifiSite->console_name.' · '.$this->unifiSite->name,
            'ip' => $this->address === null ? null : long2ip($this->address),
            'stale' => $this->stale(),
            // The connected client list and the adopted device state are explicit only after a valid read.
            'presence' => ! $this->readable() ? null : match ($this->kind) {
                'client' => $this->state === 'current' ? 'online' : 'offline',
                'device' => $this->state !== 'current' ? null : match ($this->data['state'] ?? null) {
                    'ONLINE' => 'online', 'OFFLINE' => 'offline', default => null,
                },
                default => null,
            },
            'read_at' => $this->unifiSite->last_synced_at,
            // Which documented value differs from UniFi, when the problem is a difference the user can settle.
            'difference' => $difference = match ($this->problem) {
                self::VLAN_NAME_DIFFERS => 'name',
                self::SUBNET_VLAN_DIFFERS => 'vlan',
                default => null,
            },
            'can_update' => ! $this->stale() && $this->kind === 'network' && $difference !== null,
        ];
    }
}
