<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Migration for supervisor_capacity_histories table.
 * Source: Database Schema §17, FR-07, US-080.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supervisor_capacity_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supervisor_profile_id')
                ->constrained('supervisor_profiles')
                ->onDelete('restrict');
            $table->integer('old_capacity')->nullable();
            $table->integer('new_capacity');
            $table->foreignId('changed_by')
                ->constrained('users')
                ->onDelete('restrict');
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['supervisor_profile_id', 'created_at'], 'idx_supervisor_capacity_histories_supervisor_created');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE supervisor_capacity_histories ADD CONSTRAINT chk_supervisor_capacity_histories_new_capacity CHECK (new_capacity > 0);');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('supervisor_capacity_histories');
    }
};
