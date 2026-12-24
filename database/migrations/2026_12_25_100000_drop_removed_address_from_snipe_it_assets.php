<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Snipe-IT wins: no removal in NetVibe keeps an asset from documenting the address it declares.
        Schema::table('snipe_it_assets', fn (Blueprint $table) => $table->dropColumn('removed_address'));
    }

    public function down(): void
    {
        Schema::table('snipe_it_assets', fn (Blueprint $table) => $table->unsignedInteger('removed_address')->nullable());
    }
};
