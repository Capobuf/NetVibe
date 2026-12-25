<?php

namespace App\Support;

use App\Exceptions\UnifiException;
use App\Models\Company;
use App\Models\Site;
use App\Models\UnifiConnection;
use App\Models\UnifiSite;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UnifiSync
{
    /** Outcomes of an optional read that keep the last stored data instead of failing the site. */
    private const OPTIONAL_FAILURES = ['not_found', 'unauthorized', 'forbidden', 'format', 'limit'];

    public function refresh(UnifiConnection $connection, ?int $siteId = null, bool $activatedOnly = false): void
    {
        // Each linked site may take two reads of 45 seconds: its own access and an alternative one.
        $lock = Cache::lock('unifi-connection:'.$connection->id, 90 * max(1, $connection->unifiSites()->whereNotNull('site_id')->count()));
        if (! $lock->get()) {
            throw ValidationException::withMessages(['connection' => 'Una lettura è già in corso. Attendi e riprova.']);
        }
        try {
            $current = $connection->fresh();
            if (! $current || $current->revision !== $connection->revision || ! $current->enabled) {
                throw ValidationException::withMessages(['connection' => 'La connessione è cambiata o sospesa. Ricarica la pagina.']);
            }
            $connection = $current;
            $sites = $connection->unifiSites()->whereNotNull('site_id')->whereNotNull('confirmed_at')->where('available', true)
                ->when($siteId, fn ($query) => $query->whereKey($siteId))
                ->when($activatedOnly, fn ($query) => $query->whereNotNull('inventory_activated_at'))->get();
            if ($sites->isEmpty()) {
                throw ValidationException::withMessages(['connection' => 'Collega prima una sede disponibile.']);
            }
            // Every site has its own outcome: an unreadable one must not hold back the others.
            $snapshots = $accessed = $statuses = [];
            foreach ($sites as $site) {
                $site->setRelation('unifiConnection', $connection);
                // The direct host is preferred; another access to the same UniFi site is used only when it fails.
                $accesses = collect([$site])->merge($site->alternatives())
                    ->sortBy(fn (UnifiSite $access) => $access->unifiConnection->mode === 'direct' ? 0 : 1)->values();
                foreach ($accesses as $access) {
                    try {
                        // A client per read, so each one has its own time and size budget.
                        $snapshots[$site->id] = $this->read(app(UnifiClient::class), $site, $access);
                        $accessed[$site->id] = $access->unifiConnection->mode;
                        $statuses[$site->id] = 'ok';
                        break;
                    } catch (UnifiException $exception) {
                        $statuses[$site->id] = $exception->status;
                    }
                }
            }
            DB::transaction(function () use ($connection, $sites, $snapshots, $accessed, &$statuses) {
                $current = UnifiConnection::lockForUpdate()->findOrFail($connection->id);
                if ($current->revision !== $connection->revision || ! $current->enabled) {
                    throw ValidationException::withMessages(['connection' => 'La connessione è cambiata durante la lettura. Ricarica la pagina.']);
                }
                foreach ($sites as $snapshotSite) {
                    $site = UnifiSite::lockForUpdate()->findOrFail($snapshotSite->id);
                    if ($site->site_id !== $snapshotSite->site_id || $site->confirmed_at != $snapshotSite->confirmed_at || ! $site->available) {
                        throw ValidationException::withMessages(['connection' => 'Il collegamento della sede è cambiato durante la lettura.']);
                    }
                    if ($statuses[$site->id] === 'ok') {
                        try {
                            // A savepoint per site: a snapshot that cannot be stored rolls back alone.
                            DB::transaction(fn () => $this->capture($site, $snapshots[$site->id], $accessed[$site->id]));
                        } catch (UnifiException $exception) {
                            $statuses[$site->id] = $exception->status;
                            $site->refresh();
                        }
                    }
                    $site->sync_status = $statuses[$site->id];
                    $site->save();
                }
                $current->update(['revision' => (string) Str::uuid()]);
            }, 3);
            $failed = $sites->filter(fn (UnifiSite $site) => $statuses[$site->id] !== 'ok');
            if ($failed->isNotEmpty()) {
                $messages = $failed->map(fn (UnifiSite $site) => UnifiException::messageFor($statuses[$site->id]));
                // One cause for every site reads as the connection's own error; otherwise each unread site names its cause.
                throw ValidationException::withMessages(['connection' => $failed->count() === $sites->count() && $messages->unique()->count() === 1
                    ? $messages->first()
                    : $failed->map(function (UnifiSite $site) use ($statuses) {
                        $local = $site->site()->with('company')->first();

                        return '«'.implode(' · ', array_filter([$local->company->name, $local->name])).'»: '.UnifiException::messageFor($statuses[$site->id]);
                    })->implode(' ')]);
            }
        } finally {
            $lock->release();
        }
    }

    private function capture(UnifiSite $site, array $snapshot, string $access): void
    {
        Company::whereHas('sites', fn ($query) => $query->whereKey($site->site_id))->lockForUpdate()->firstOrFail();
        Site::whereKey($site->site_id)->lockForUpdate()->firstOrFail();
        // Occupation rules read the source health from the database: a recovered site must count as readable.
        $site->update(['sync_status' => 'ok']);
        app(UnifiInventory::class)->capture($site, $snapshot['devices']);
        app(UnifiIpam::class)->capture($site, $snapshot['networks'], $snapshot['clients'], $snapshot['devices'], $snapshot['reservations'], $snapshot['wired'] ?? null);
        $site->last_synced_at = now();
        $site->last_access = $access;
    }

    /** Reads one UniFi site through the given access; the acquired data always belongs to the linked site. */
    private function read(UnifiClient $client, UnifiSite $site, UnifiSite $access): array
    {
        $connection = $access->unifiConnection;
        $console = $connection->mode === 'cloud' ? $access->console_id : null;
        $devices = [];
        $ignored = $site->unifiDevices()->where('status', 'ignored')->pluck('external_id')->all();
        foreach ($client->devices($connection, $access->external_site_id, $console) as $device) {
            if (in_array($device['state'], ['PENDING_ADOPTION', 'ADOPTING'], true)) {
                continue;
            }
            $devices[] = in_array($device['id'], $ignored, true) ? $device
                : $client->device($connection, $access->external_site_id, $device['id'], $console);
        }
        try {
            $networks = $client->networkDetails($connection, $access->external_site_id, $access->version, $console);
        } catch (UnifiException $exception) {
            if ($exception->status !== 'unsupported') {
                throw $exception;
            }
            $networks = null;
        }
        $clients = $client->clients($connection, $access->external_site_id, $console);
        $reference = array_column($client->sites($connection, $console), 'reference', 'id')[$access->external_site_id] ?? null;
        $reservations = null;
        try {
            $reservations = $reference ? $client->reservations($connection, $reference, $console) : null;
        } catch (UnifiException $exception) {
            // A console without access to the client configuration keeps its last reservations as not updated.
            if (! in_array($exception->status, self::OPTIONAL_FAILURES, true)) {
                throw $exception;
            }
        }

        $wired = null;
        try {
            $wired = $reference ? $client->wiredPorts($connection, $reference, $console) : null;
        } catch (UnifiException $exception) {
            // Without the Network application statistics clients keep only their uplink device.
            if (! in_array($exception->status, self::OPTIONAL_FAILURES, true)) {
                throw $exception;
            }
        }

        return compact('devices', 'networks', 'clients', 'reservations', 'wired');
    }
}
