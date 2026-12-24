<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Declared IP and MAC, derived from the snapshot and indexed: the duplicate check of each asset
        // no longer reads the snapshot of every other one. LEFT keeps an oversized mapped value from failing the row.
        Schema::table('snipe_it_assets', function (Blueprint $table) {
            $table->string('network_ip', 64)->nullable()->virtualAs("LEFT(JSON_VALUE(`snapshot`, '$.network.ip'), 64)");
            $table->string('network_mac', 64)->nullable()->virtualAs("LEFT(JSON_VALUE(`snapshot`, '$.network.mac'), 64)");
            $table->index(['sync_id', 'network_ip']);
            $table->index(['sync_id', 'network_mac']);
        });
    }

    public function down(): void
    {
        Schema::table('snipe_it_assets', function (Blueprint $table) {
            $table->dropIndex(['sync_id', 'network_ip']);
            $table->dropIndex(['sync_id', 'network_mac']);
            $table->dropColumn(['network_ip', 'network_mac']);
        });
    }
};
