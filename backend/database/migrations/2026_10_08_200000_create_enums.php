<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Creates all custom PostgreSQL ENUMs required by the platform schema.
 * Must run before any table migration that references these types.
 * Source: Database Schema §9.1, §9.2, §10, §11.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("CREATE TYPE user_status AS ENUM ('pending', 'active', 'suspended', 'disabled')");
            DB::statement("CREATE TYPE user_role_scope AS ENUM ('student', 'team_leader', 'supervisor', 'coordinator', 'admin')");
            DB::statement("CREATE TYPE submission_status AS ENUM ('draft', 'submitted', 'locked', 'revision_requested')");
            DB::statement("CREATE TYPE evaluation_status AS ENUM ('draft', 'approved', 'revised')");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP TYPE IF EXISTS evaluation_status');
            DB::statement('DROP TYPE IF EXISTS submission_status');
            DB::statement('DROP TYPE IF EXISTS user_role_scope');
            DB::statement('DROP TYPE IF EXISTS user_status');
        }
    }
};
