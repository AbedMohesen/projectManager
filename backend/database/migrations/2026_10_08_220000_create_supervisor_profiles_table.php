<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Migration for supervisor_profiles table.
 * Source: Database Schema §14, FR-05, FR-06, FR-07.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supervisor_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->unique('uq_supervisor_profiles_user_id')
                ->constrained('users')
                ->onDelete('restrict');
            $table->integer('capacity');
            $table->text('bio')->nullable();
            $table->boolean('is_accepting_registrations')->default(false);
            $table->timestampsTz();

            $table->index(['is_accepting_registrations', 'capacity'], 'idx_supervisor_profiles_capacity_accepting');
        });

        // Add check constraint for capacity > 0 (supported in PostgreSQL and modern SQLite)
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE supervisor_profiles ADD CONSTRAINT chk_supervisor_profiles_capacity CHECK (capacity > 0);');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('supervisor_profiles');
    }
};
