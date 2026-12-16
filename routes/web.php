<?php

use App\Http\Controllers\CableController;
use App\Http\Controllers\CableLabelController;
use App\Http\Controllers\CableLabelTemplateController;
use App\Http\Controllers\CompanyController;
use App\Http\Controllers\CompanyIntegrationController;
use App\Http\Controllers\CompanyUserController;
use App\Http\Controllers\DeviceController;
use App\Http\Controllers\DeviceInterfaceController;
use App\Http\Controllers\DeviceIpController;
use App\Http\Controllers\DeviceModelController;
use App\Http\Controllers\ExcludedRangeController;
use App\Http\Controllers\FloorController;
use App\Http\Controllers\GoogleDriveController;
use App\Http\Controllers\IpAddressController;
use App\Http\Controllers\IpamExportController;
use App\Http\Controllers\IpSearchController;
use App\Http\Controllers\IpStatusController;
use App\Http\Controllers\ManufacturerController;
use App\Http\Controllers\MikrotikController;
use App\Http\Controllers\ModelPanelController;
use App\Http\Controllers\ModelTypeController;
use App\Http\Controllers\NetworkExclusionController;
use App\Http\Controllers\RackController;
use App\Http\Controllers\RackDocumentController;
use App\Http\Controllers\SiteController;
use App\Http\Controllers\SmtpSettingController;
use App\Http\Controllers\SnipeItController;
use App\Http\Controllers\SnipeItSyncController;
use App\Http\Controllers\SubnetController;
use App\Http\Controllers\SubnetSummaryEntryController;
use App\Http\Controllers\TopologyController;
use App\Http\Controllers\UnifiController;
use App\Http\Controllers\UnifiInventoryController;
use App\Http\Controllers\UnifiIpamController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\VlanController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/', fn () => to_route('companies.index'))->name('home');
    Route::redirect('dashboard', '/')->name('dashboard');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('device-models/{model}/assets/{asset}', [DeviceModelController::class, 'asset'])->name('device-models.assets');
    Route::get('devices/models', [DeviceModelController::class, 'index'])->name('device-models.index');
    Route::prefix('devices')->middleware('can:administer')->scopeBindings()->group(function () {
        Route::delete('model-types', [ModelTypeController::class, 'bulkDestroy'])->name('model-types.bulk-destroy');
        Route::resource('model-types', ModelTypeController::class)->parameters(['model-types' => 'modelType'])->only(['store', 'update', 'destroy']);
        Route::delete('manufacturers', [ManufacturerController::class, 'bulkDestroy'])->name('manufacturers.bulk-destroy');
        Route::resource('manufacturers', ManufacturerController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
        Route::get('manufacturers/{manufacturer}/models/{model}/deletion-impact', [DeviceModelController::class, 'deletionImpact'])->name('manufacturers.models.deletion-impact');
        Route::resource('manufacturers.models', DeviceModelController::class)->only(['store', 'update', 'edit', 'destroy']);
        Route::post('manufacturers/{manufacturer}/models/{model}/panel', [ModelPanelController::class, 'update'])->name('manufacturers.models.panel.update');
        Route::post('manufacturers/{manufacturer}/models/{model}/mikrotik-ports', [ModelPanelController::class, 'mikrotikPorts'])->name('manufacturers.models.mikrotik-ports');
        Route::post('manufacturers/{manufacturer}/models/{model}/unifi-ports', [ModelPanelController::class, 'unifiPorts'])->name('manufacturers.models.unifi-ports');
    });
    Route::redirect('search', '/companies');
    Route::resource('companies', CompanyController::class)->only(['index']);

    Route::middleware('can:access-company,company')->scopeBindings()->group(function () {
        Route::get('companies/{company}/sites/{site}/topology', [TopologyController::class, 'index'])->name('companies.sites.topology.index');
        Route::get('companies/{company}/sites/{site}/floors/{floor}/image', [FloorController::class, 'image'])->name('companies.sites.floors.image');
        Route::post('companies/{company}/sites/{site}/floors/plans', [FloorController::class, 'plans'])->name('companies.sites.floors.plans');
        Route::put('companies/{company}/sites/{site}/floors/{floor}/layout', [FloorController::class, 'layout'])->name('companies.sites.floors.layout');
        Route::delete('companies/{company}/sites/{site}/floors/created-devices', [FloorController::class, 'discardDevices'])->name('companies.sites.floors.discard-devices');
        Route::resource('companies.sites.floors', FloorController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
        Route::get('companies/{company}/sites/{site}/racks/documentation/{rack?}', [RackDocumentController::class, 'show'])->name('companies.sites.racks.documentation');
        Route::get('companies/{company}/sites/{site}/racks/{rack}/cables/{cableId}/labels', [CableLabelController::class, 'show'])->whereNumber('cableId')->name('companies.sites.racks.cables.labels');
        Route::resource('companies.sites.racks', RackController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
        Route::post('companies/{company}/sites/{site}/racks/{rack}/cables', [RackController::class, 'storeCable'])->name('companies.sites.racks.cables.store');
        Route::post('companies/{company}/sites/{site}/cables', [CableController::class, 'store'])->name('companies.sites.cables.store');
        Route::delete('companies/{company}/sites/{site}/cables/{cableId}', [CableController::class, 'destroy'])->whereNumber('cableId')->name('companies.sites.cables.destroy');
        Route::get('companies/{company}/sites/{site}/devices/{device}/deletion-impact', [DeviceController::class, 'deletionImpact'])->name('companies.sites.devices.deletion-impact');
        Route::get('companies/{company}/sites/{site}/devices/{device}/integrations', [DeviceController::class, 'integrations'])->name('companies.sites.devices.integrations');
        Route::get('companies/{company}/sites/{site}/devices/{device}/image', [DeviceController::class, 'image'])->name('companies.sites.devices.image');
        Route::patch('companies/{company}/sites/{site}/devices/{device}/classification', [DeviceController::class, 'classification'])->name('companies.sites.devices.classification');
        Route::resource('companies.sites.devices', DeviceController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
        Route::prefix('companies/{company}/sites/{site}/devices/{device}/mikrotik')->name('companies.sites.devices.mikrotik.')
            ->middleware(['can:administer', 'throttle:10,1'])->group(function () {
                Route::put('/', [MikrotikController::class, 'update'])->name('update');
                Route::delete('/', [MikrotikController::class, 'destroy'])->name('destroy');
                Route::post('setup-command', [MikrotikController::class, 'setupCommand'])->name('setup-command');
                Route::post('verify', [MikrotikController::class, 'verify'])->name('verify');
                Route::post('activate', [MikrotikController::class, 'activate'])->name('activate');
                Route::post('sync', [MikrotikController::class, 'sync'])->name('sync');
                Route::post('associate', [MikrotikController::class, 'associate'])->name('associate');
                Route::post('analyze', [MikrotikController::class, 'analyze'])->name('analyze');
                Route::get('sources/{source}/exclusion', [NetworkExclusionController::class, 'sourcePreview'])->name('sources.exclusion.preview');
                Route::put('sources/{source}/exclusion', [NetworkExclusionController::class, 'source'])->name('sources.exclusion.update');
            });
        Route::put('companies/{company}/sites/{site}/unifi/observations/{observation}', [UnifiIpamController::class, 'update'])
            ->whereNumber('observation')->name('companies.sites.unifi.observations.update');
        Route::resource('companies.sites.devices.interfaces', DeviceInterfaceController::class)->only(['show', 'store', 'update', 'destroy']);
        Route::post('companies/{company}/snipe-it/assets/{asset}/restore-ip', [SnipeItSyncController::class, 'restoreIp'])
            ->whereNumber('asset')->name('companies.snipe-it.restore-ip');
        Route::resource('companies.sites.devices.ip-addresses', DeviceIpController::class)->parameters(['ip-addresses' => 'ipAddress'])->only(['store', 'destroy']);
        Route::get('companies/{company}', [CompanyController::class, 'show'])->name('companies.show');
        Route::get('companies/{company}/settings', [CompanyController::class, 'show'])->name('companies.settings.show');
        Route::get('companies/{company}/settings/integrations', [CompanyIntegrationController::class, 'show'])->name('companies.settings.integrations.show');
        Route::get('companies/{company}/settings/integrations/unifi', [UnifiController::class, 'index'])->name('companies.settings.integrations.unifi.index');
        Route::get('companies/{company}/settings/integrations/mikrotik', [CompanyIntegrationController::class, 'mikrotik'])->name('companies.settings.integrations.mikrotik');
        Route::get('companies/{company}/sites/{site}/deletion-impact', [SiteController::class, 'deletionImpact'])->name('companies.sites.deletion-impact');
        Route::resource('companies.sites', SiteController::class)->only(['store', 'update', 'destroy']);
        Route::prefix('companies/{company}/settings')->name('companies.settings.')->middleware('can:administer')->group(function () {
            Route::resource('users', CompanyUserController::class)->only(['index', 'store', 'destroy']);
            Route::put('integrations/retention', [CompanyIntegrationController::class, 'retention'])->name('integrations.retention.update');
            Route::get('integrations/google-drive', [GoogleDriveController::class, 'index'])->name('integrations.google-drive.index');
            Route::prefix('integrations/snipe-it')->name('integrations.snipe-it.')->group(function () {
                Route::get('/', [SnipeItController::class, 'edit'])->name('edit');
                Route::put('/', [SnipeItController::class, 'update'])->middleware('throttle:20,1')->name('update');
                Route::delete('/', [SnipeItController::class, 'destroy'])->name('destroy');
                Route::post('test', [SnipeItController::class, 'test'])->middleware('throttle:10,1')->name('test');
                Route::get('mapping', [SnipeItController::class, 'mapping'])->name('mapping');
                Route::post('fields', [SnipeItController::class, 'fields'])->middleware('throttle:10,1')->name('fields');
                Route::put('fields', [SnipeItController::class, 'mapFields'])->middleware('throttle:10,1')->name('map-fields');
                Route::post('companies', [SnipeItController::class, 'companies'])->middleware('throttle:10,1')->name('companies');
                Route::post('association', [SnipeItController::class, 'associate'])->middleware('throttle:10,1')->name('associate');
                Route::get('records', [SnipeItSyncController::class, 'index'])->name('records');
                Route::get('options', [SnipeItSyncController::class, 'options'])->name('options');
                Route::post('sync', [SnipeItSyncController::class, 'refresh'])->middleware('throttle:5,1')->name('sync');
                Route::post('confirm', [SnipeItSyncController::class, 'confirm'])->name('confirm');
                Route::post('bulk', [SnipeItSyncController::class, 'bulk'])->name('bulk');
                Route::post('detach', [SnipeItSyncController::class, 'detach'])->name('detach');
            });
        });
        Route::get('companies/{company}/sites/{site}', [CompanyController::class, 'show'])
            ->scopeBindings()->name('companies.sites.show');

        Route::scopeBindings()->group(function () {
            Route::get('companies/{company}/sites/{site}/subnets/{subnet}/exclusion', [NetworkExclusionController::class, 'subnetPreview'])->name('companies.sites.subnets.exclusion.preview');
            Route::put('companies/{company}/sites/{site}/subnets/{subnet}/exclusion', [NetworkExclusionController::class, 'subnet'])->name('companies.sites.subnets.exclusion.update');
            Route::get('companies/{company}/sites/{site}/vlans/{vlan}/exclusion', [NetworkExclusionController::class, 'vlanPreview'])->name('companies.sites.vlans.exclusion.preview');
            Route::put('companies/{company}/sites/{site}/vlans/{vlan}/exclusion', [NetworkExclusionController::class, 'vlan'])->name('companies.sites.vlans.exclusion.update');
            Route::get('companies/{company}/sites/{site}/search', [IpSearchController::class, 'index'])
                ->name('companies.sites.search.index');
            Route::get('companies/{company}/sites/{site}/search/suggestions', [IpSearchController::class, 'suggestions'])
                ->name('companies.sites.search.suggestions');
            Route::get('companies/{company}/sites/{site}/ipam/download', [IpamExportController::class, 'site'])
                ->name('companies.sites.ipam.download');
            Route::get('companies/{company}/sites/{site}/subnets/{subnet}/download', [IpamExportController::class, 'subnet'])
                ->name('companies.sites.subnets.download');
            Route::resource('companies.sites.subnets', SubnetController::class)->only(['index', 'show']);
            Route::resource('companies.sites.vlans', VlanController::class)->only(['index', 'show']);
        });

        Route::scopeBindings()->group(function () {
            Route::resource('companies.sites.subnets.summary-entries', SubnetSummaryEntryController::class)
                ->parameters(['summary-entries' => 'summaryEntry'])->only(['store', 'update', 'destroy']);
            Route::resource('companies.sites.subnets.excluded-ranges', ExcludedRangeController::class)
                ->parameters(['excluded-ranges' => 'excludedRange'])->only(['store', 'update']);
            Route::delete('companies/{company}/sites/{site}/subnets/{subnet}/excluded-ranges', [ExcludedRangeController::class, 'destroy'])
                ->name('companies.sites.subnets.excluded-ranges.destroy');
            Route::resource('companies.sites.subnets.ip-addresses', IpAddressController::class)
                ->parameters(['ip-addresses' => 'ipAddress'])->only(['store', 'update', 'destroy']);
            Route::get('companies/{company}/sites/{site}/vlans/{vlan}/deletion-impact', [VlanController::class, 'deletionImpact'])
                ->name('companies.sites.vlans.deletion-impact');
            Route::get('companies/{company}/sites/{site}/subnets/{subnet}/deletion-impact', [SubnetController::class, 'deletionImpact'])
                ->name('companies.sites.subnets.deletion-impact');
            Route::resource('companies.sites.vlans', VlanController::class)->only(['store', 'update', 'destroy']);
            Route::resource('companies.sites.subnets', SubnetController::class)->only(['store', 'update', 'destroy']);
        });
    });

    Route::prefix('administration')->name('administration.')->middleware('can:administer')->group(function () {
        Route::redirect('integrations', '/administration/integrations/snipe-it')->name('integrations.index');
        Route::get('integrations/mikrotik', [CompanyIntegrationController::class, 'mikrotik'])->name('integrations.mikrotik');
        Route::prefix('integrations/unifi')->name('integrations.unifi.')->group(function () {
            Route::get('/', [UnifiController::class, 'index'])->name('index');
            Route::post('/', [UnifiController::class, 'store'])->middleware('throttle:20,1')->name('store');
            Route::put('{unifiConnection}', [UnifiController::class, 'update'])->middleware('throttle:20,1')->name('update');
            Route::delete('{unifiConnection}', [UnifiController::class, 'destroy'])->name('destroy');
            Route::post('{unifiConnection}/verify', [UnifiController::class, 'verify'])->middleware('throttle:10,1')->name('verify');
            Route::post('{unifiConnection}/discover', [UnifiController::class, 'discover'])->middleware('throttle:5,1')->name('discover');
            Route::post('{unifiConnection}/sync', [UnifiInventoryController::class, 'refresh'])->middleware('throttle:5,1')->name('sync');
            Route::post('{unifiConnection}/inventory/activate', [UnifiInventoryController::class, 'activate'])->name('inventory.activate');
            Route::post('{unifiConnection}/inventory/{unifiDevice}/resolve', [UnifiInventoryController::class, 'resolve'])->name('inventory.resolve');
            Route::post('{unifiConnection}/inventory/{unifiDevice}/adopt', [UnifiInventoryController::class, 'adopt'])->name('inventory.adopt');
            Route::post('{unifiConnection}/inventory/{unifiDevice}/port', [UnifiInventoryController::class, 'port'])->name('inventory.port');
            Route::put('{unifiConnection}/consoles', [UnifiController::class, 'selectConsoles'])->middleware('throttle:5,1')->name('select-consoles');
            Route::put('{unifiConnection}/sites/{unifiSite}', [UnifiController::class, 'associate'])->name('associate');
            Route::delete('{unifiConnection}/sites/{unifiSite}', [UnifiController::class, 'revoke'])->name('revoke');
        });
        Route::prefix('integrations/google-drive')->name('integrations.google-drive.')->controller(GoogleDriveController::class)->group(function () {
            Route::get('/', 'index')->name('index');
            Route::put('settings', 'settings')->middleware('throttle:10,1')->name('settings');
            Route::get('connect', 'connect')->name('connect');
            Route::get('callback', 'callback')->name('callback');
            Route::get('accounts/{googleDriveAccount}/token', 'token')->middleware('throttle:30,1')->name('token');
            Route::delete('accounts/{googleDriveAccount}', 'disconnect')->name('disconnect');
            Route::post('/', 'store')->middleware('throttle:10,1')->name('store');
            Route::put('{googleDriveSync}', 'update')->name('update');
            Route::delete('{googleDriveSync}', 'destroy')->name('destroy');
            Route::post('{googleDriveSync}/sync', 'run')->middleware('throttle:5,1')->name('sync');
        });
        Route::prefix('integrations/snipe-it')->name('integrations.snipe-it.')->group(function () {
            Route::get('/', [SnipeItController::class, 'edit'])->name('edit');
            Route::put('/', [SnipeItController::class, 'update'])->middleware('throttle:20,1')->name('update');
            Route::delete('/', [SnipeItController::class, 'destroy'])->name('destroy');
            Route::put('interval', [SnipeItController::class, 'interval'])->name('interval');
            Route::post('test', [SnipeItController::class, 'test'])->middleware('throttle:10,1')->name('test');
            Route::post('fields', [SnipeItController::class, 'fields'])->middleware('throttle:10,1')->name('fields');
            Route::put('fields', [SnipeItController::class, 'mapFields'])->middleware('throttle:10,1')->name('map-fields');
        });
        Route::get('labels', [CableLabelTemplateController::class, 'index'])->name('labels.index');
        Route::post('labels', [CableLabelTemplateController::class, 'store'])->name('labels.store');
        Route::put('labels/{template}', [CableLabelTemplateController::class, 'update'])->name('labels.update');
        Route::delete('labels/{template}', [CableLabelTemplateController::class, 'destroy'])->name('labels.destroy');
        Route::resource('users', UserController::class)->only(['index', 'store', 'destroy']);
        Route::get('email', [SmtpSettingController::class, 'edit'])->name('email.edit');
        Route::put('email', [SmtpSettingController::class, 'update'])->name('email.update');
        Route::post('email/test', [SmtpSettingController::class, 'sendTest'])->middleware('throttle:smtp-test')->name('email.test');
        Route::redirect('/', '/administration/users')->name('index');
        Route::get('ip-statuses/{ipStatus}/deletion-impact', [IpStatusController::class, 'deletionImpact'])->name('ip-statuses.deletion-impact');
        Route::get('companies/{company}/deletion-impact', [CompanyController::class, 'deletionImpact'])->name('companies.deletion-impact');
        Route::resource('ip-statuses', IpStatusController::class)
            ->parameters(['ip-statuses' => 'ipStatus'])->only(['index', 'store', 'update', 'destroy']);
        Route::resource('companies', CompanyController::class)->only(['store', 'update', 'destroy']);
    });
});

require __DIR__.'/settings.php';
