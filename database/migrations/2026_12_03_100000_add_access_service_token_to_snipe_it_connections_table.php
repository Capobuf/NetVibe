<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Optional Cloudflare Access service token for installations behind Cloudflare Zero Trust.
        Schema::table('snipe_it_connections', function (Blueprint $table) {
            $table->string('access_client_id')->nullable();
            $table->text('access_client_secret')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('snipe_it_connections', function (Blueprint $table) {
            $table->dropColumn(['access_client_id', 'access_client_secret']);
        });
    }
};
