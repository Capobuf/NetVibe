<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\GoogleDriveAccount;
use App\Models\GoogleDriveSetting;
use App\Models\GoogleDriveSync;
use App\Models\User;
use App\Support\GoogleDrive;
use App\Support\Ipv4Cidr;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Mockery;
use Tests\TestCase;

class GoogleDriveTest extends TestCase
{
    use RefreshDatabase;

    public function test_company_users_cannot_configure_drive_or_its_syncs(): void
    {
        $this->actingAs(User::factory()->create(['is_superadmin' => false]));

        $this->get(route('administration.integrations.google-drive.index'))->assertForbidden();
        $this->put(route('administration.integrations.google-drive.settings'), [
            'client_id' => '1-abc.apps.googleusercontent.com', 'client_secret' => 's', 'api_key' => 'k',
        ])->assertForbidden();
        $this->assertDatabaseCount('google_drive_settings', 0);
    }

    public function test_the_return_page_after_the_google_consent_stays_inside_the_application(): void
    {
        $this->sync();
        $this->actingAs(User::factory()->create(['is_superadmin' => true]));

        $this->get(route('administration.integrations.google-drive.connect'), ['Referer' => 'https://esterno.example/pagina']);

        $this->assertSame('/pagina', session('google-drive.return'));
    }

    public function test_sync_creates_a_native_sheet_then_overwrites_the_same_file_and_recreates_it_when_trashed(): void
    {
        $this->freezeTime();
        $sync = $this->sync();
        $site = $sync->company->sites()->create(['name' => 'Torino']);
        $site->subnets()->create([...Ipv4Cidr::parse('10.0.0.0/24'), 'vlan_id' => $site->vlans()->create(['tag' => 10])->id])
            ->ipAddresses()->create(['address' => ip2long('10.0.0.5')]);
        Http::preventStrayRequests();
        Http::fake([
            'oauth2.googleapis.com/token' => Http::response(['access_token' => 'access', 'expires_in' => 3600]),
            'www.googleapis.com/drive/v3/files/sheet-1*' => Http::sequence()->push(['id' => 'sheet-1', 'trashed' => false])->push(['id' => 'sheet-1', 'trashed' => true]),
            'www.googleapis.com/upload/drive/v3/files/sheet-1*' => Http::response(['id' => 'sheet-1', 'webViewLink' => 'https://docs.google.com/spreadsheets/d/sheet-1']),
            'www.googleapis.com/upload/drive/v3/files?*' => Http::sequence()
                ->push(['id' => 'sheet-1', 'webViewLink' => 'https://docs.google.com/spreadsheets/d/sheet-1'])
                ->push(['id' => 'sheet-2', 'webViewLink' => 'https://docs.google.com/spreadsheets/d/sheet-2']),
            'sheets.googleapis.com/*' => $this->convertedSheets(),
        ]);
        $drive = app(GoogleDrive::class);

        $this->assertSame('created', $drive->sync($sync));
        Http::assertSent(fn (Request $request) => $request->method() === 'POST' && str_contains($request->url(), 'uploadType=multipart')
            && str_contains($request->body(), 'google-apps.spreadsheet')
            && str_contains($request->body(), '"parents":["folder"]'));
        // Every sheet is cut from the converted 1000 × 26 grid to band, content and footer: the Riepilogo with one
        // network, the VLAN sheet with its subnet block (2 rows), the headings and one address.
        Http::assertSent(fn (Request $request) => str_contains($request->url(), 'sheet-1:getByDataFilter')
            && $request['dataFilters'] === [['a1Range' => "'Riepilogo'!D4"], ['a1Range' => "'VLAN 10'!J6"]]);
        Http::assertSent(fn (Request $request) => str_ends_with($request->url(), 'sheet-1:batchUpdate') && $request['requests'] === [
            ['updateSheetProperties' => [
                'properties' => ['sheetId' => 0, 'gridProperties' => ['rowCount' => 4, 'columnCount' => 4]],
                'fields' => 'gridProperties.rowCount,gridProperties.columnCount',
            ]],
            ['updateSheetProperties' => [
                'properties' => ['sheetId' => 1, 'gridProperties' => ['rowCount' => 6, 'columnCount' => 10]],
                'fields' => 'gridProperties.rowCount,gridProperties.columnCount',
            ]],
        ]);
        $this->assertSame('updated', $drive->sync($sync->refresh()));
        Http::assertSent(fn (Request $request) => $request->method() === 'PATCH' && str_contains($request->url(), 'files/sheet-1?uploadType=media'));
        $this->assertSame('recreated', $drive->sync($sync->refresh()));

        $this->assertDatabaseHas('google_drive_syncs', ['id' => $sync->id, 'file_id' => 'sheet-2', 'error' => null]);
        // One token serves every sync, and whoever reads the cache cannot use it.
        $this->assertCount(1, Http::recorded(fn (Request $request) => str_contains($request->url(), 'oauth2.googleapis.com/token')));
        $cached = Cache::get('google-drive-token:'.$sync->account_id);
        $this->assertNotNull($cached);
        $this->assertStringNotContainsString('access', $cached);
    }

    public function test_grid_is_not_cut_blindly_and_a_failed_cut_keeps_the_written_file(): void
    {
        $this->freezeTime();
        $sync = $this->sync();
        Http::preventStrayRequests();
        Http::fake([
            'oauth2.googleapis.com/token' => Http::response(['access_token' => 'access', 'expires_in' => 3600]),
            'www.googleapis.com/upload/drive/v3/files?*' => Http::response(['id' => 'sheet-1', 'webViewLink' => 'https://docs.google.com/spreadsheets/d/sheet-1']),
            'www.googleapis.com/drive/v3/files/sheet-1*' => Http::response(['id' => 'sheet-1', 'trashed' => false]),
            'www.googleapis.com/upload/drive/v3/files/sheet-1*' => Http::response(['id' => 'sheet-1', 'webViewLink' => 'https://docs.google.com/spreadsheets/d/sheet-1']),
            'sheets.googleapis.com/*' => Http::sequence()
                ->pushResponse(Http::response(['sheets' => [[
                    'properties' => ['sheetId' => 0, 'title' => 'Riepilogo', 'gridProperties' => ['rowCount' => 1000, 'columnCount' => 26]],
                    'data' => [['rowData' => [['values' => [['formattedValue' => 'Contenuto di un’altra sincronizzazione']]]]]],
                ]]]))
                ->pushResponse(Http::response(['error' => ['code' => 403, 'details' => [['reason' => 'SERVICE_DISABLED']]]], 403)),
        ]);
        $drive = app(GoogleDrive::class);

        $this->assertNull($drive->sync($sync));
        $this->assertDatabaseHas('google_drive_syncs', ['id' => $sync->id, 'file_id' => 'sheet-1',
            'error' => 'Foglio scritto su Drive, ma Google Sheets non restituisce il contenuto appena inviato: righe e colonne vuote non rimosse.']);
        Http::assertNotSent(fn (Request $request) => str_ends_with($request->url(), ':batchUpdate'));

        // The next run updates the same file instead of creating another one.
        $this->assertNull($drive->sync($sync->refresh()));
        Http::assertSent(fn (Request $request) => $request->method() === 'PATCH' && str_contains($request->url(), 'files/sheet-1?uploadType=media'));
        $this->assertDatabaseHas('google_drive_syncs', ['id' => $sync->id, 'file_id' => 'sheet-1',
            'error' => 'Foglio scritto su Drive, ma Google Sheets API non è abilitata nel progetto Google Cloud: abilitala per rimuovere righe e colonne vuote.']);
    }

    public function test_revoked_access_is_recorded_on_the_sync(): void
    {
        $sync = $this->sync();
        Http::preventStrayRequests();
        Http::fake(['oauth2.googleapis.com/token' => Http::response(['error' => 'invalid_grant'], 400)]);

        $this->assertNull(app(GoogleDrive::class)->sync($sync));

        $this->assertSame('Accesso Google revocato o scaduto: collega di nuovo l’account.', $sync->refresh()->error);
    }

    public function test_the_scheduled_command_retries_a_failed_sync_within_the_hour_instead_of_its_interval(): void
    {
        $failed = $this->sync();
        $weekly = fn (string $company, array $state) => GoogleDriveSync::create([
            'company_id' => Company::create(['name' => $company])->id, 'account_id' => $failed->account_id,
            'folder_id' => 'folder', 'folder_name' => 'IPAM', 'interval' => 10080, ...$state,
        ]);
        $error = 'Google Drive non raggiungibile: riprova più tardi.';
        $failed->forceFill(['interval' => 10080, 'synced_at' => now()->subHours(2), 'error' => $error])->saveQuietly();
        $weekly('Sana', ['synced_at' => now()->subHours(2)]);
        $weekly('Appena fallita', ['synced_at' => now()->subMinutes(10), 'error' => $error]);
        $this->mock(GoogleDrive::class)->shouldReceive('sync')->once()
            ->with(Mockery::on(fn (GoogleDriveSync $sync) => $sync->is($failed)))->andReturn('updated');

        $this->artisan('google-drive:sync')->assertSuccessful();
    }

    /** Sheets API as Google answers after a conversion: each sheet at 1000 × 26, with the footer in the cell read. */
    private function convertedSheets(): \Closure
    {
        return fn (Request $request) => str_ends_with($request->url(), ':batchUpdate') ? Http::response(['replies' => []]) : Http::response([
            'sheets' => array_map(fn (array $filter, int $index) => [
                'properties' => ['sheetId' => $index, 'title' => str_replace("''", "'", Str::between($filter['a1Range'], "'", "'!")),
                    'gridProperties' => ['rowCount' => 1000, 'columnCount' => 26]],
                'data' => [['rowData' => [['values' => [['formattedValue' => 'Generato il '.now('Europe/Rome')->format('d/m/Y H:i')]]]]]],
            ], $request['dataFilters'], array_keys($request['dataFilters'])),
        ]);
    }

    private function sync(): GoogleDriveSync
    {
        GoogleDriveSetting::create(['id' => 1, 'client_id' => '1-abc.apps.googleusercontent.com', 'client_secret' => 's', 'api_key' => 'k']);
        $account = GoogleDriveAccount::create(['email' => 'ops@example.com', 'refresh_token' => 'refresh']);

        return GoogleDriveSync::create([
            'company_id' => Company::create(['name' => 'Alfa'])->id, 'account_id' => $account->id,
            'folder_id' => 'folder', 'folder_name' => 'IPAM', 'interval' => 60,
        ]);
    }
}
