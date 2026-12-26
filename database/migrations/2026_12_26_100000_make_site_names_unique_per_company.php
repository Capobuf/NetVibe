<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Existing duplicates would block the index: the later ones become «Name (2)», «Name (3)»…
        $duplicate = fn () => DB::table('sites')->join('sites as earlier', fn ($join) => $join
            ->on('earlier.company_id', 'sites.company_id')->on('earlier.name', 'sites.name')->on('earlier.id', '<', 'sites.id'))
            ->orderBy('sites.id')->first(['sites.id', 'sites.company_id', 'sites.name']);
        while ($site = $duplicate()) {
            $number = 2;
            do {
                $name = mb_substr($site->name, 0, 240)." ($number)";
                $number++;
            } while (DB::table('sites')->where('company_id', $site->company_id)->where('name', $name)->exists());
            DB::table('sites')->where('id', $site->id)->update(['name' => $name]);
        }
        Schema::table('sites', fn (Blueprint $table) => $table->unique(['company_id', 'name']));
    }

    public function down(): void
    {
        // The unique index replaced the one of the foreign key, which cannot stay without.
        if (! Schema::hasIndex('sites', ['company_id'])) {
            Schema::table('sites', fn (Blueprint $table) => $table->index('company_id'));
        }
        Schema::table('sites', fn (Blueprint $table) => $table->dropUnique(['company_id', 'name']));
    }
};
