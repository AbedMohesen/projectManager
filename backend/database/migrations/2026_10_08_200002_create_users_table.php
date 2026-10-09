<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Replaces the default Laravel users table with the platform-specific schema.
 * Source: Database Schema §12 (users table).
 *
 * Key decisions:
 * - Uses `user_status` ENUM for status (pending | active | suspended | disabled).
 * - `faculty_id` NOT NULL — every user belongs to a faculty.
 * - `department_id` NULL — admin/coordinator may not have a department.
 * - `university_id` NULL with partial UNIQUE index (active, non-null rows only).
 * - Soft deletes via `deleted_at` for administrative deactivation.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();

            // Role FK — set before table body for FK ordering
            $table->unsignedBigInteger('role_id');

            // Academic affiliation
            $table->unsignedBigInteger('faculty_id');
            $table->unsignedBigInteger('department_id')->nullable(); // NULL valid for admin/coordinator

            // Identity
            $table->string('university_id', 100)->nullable();         // Partial UNIQUE enforced via raw index below
            $table->string('university_email', 255)->unique();        // uq_users_university_email
            $table->string('name', 255);
            $table->string('password', 255);

            // Account state — casted to user_status ENUM in PostgreSQL
            $table->string('status', 20)->default('pending');         // Maps to user_status ENUM via DB::statement cast

            // Timestamps (nullable = allowed by schema)
            $table->timestampTz('email_verified_at')->nullable();
            $table->timestampTz('last_login_at')->nullable();
            $table->timestampTz('last_activity_at')->nullable();

            // Laravel Sanctum / Auth compatibility
            $table->rememberToken();                                   // varchar(100), nullable

            $table->timestampsTz();
            $table->softDeletesTz();                                   // deleted_at timestamptz NULL
        });

        // Partial UNIQUE: university_id must be unique among non-deleted rows with a value
        DB::statement(
            'CREATE UNIQUE INDEX uq_users_university_id_active ON users (university_id) WHERE deleted_at IS NULL AND university_id IS NOT NULL'
        );

        // Composite indexes for common query patterns
        DB::statement('CREATE INDEX idx_users_faculty_department ON users (faculty_id, department_id)');
        DB::statement('CREATE INDEX idx_users_role_status ON users (role_id, status)');
        DB::statement('CREATE INDEX idx_users_status ON users (status)');

        // Cast status column to the ENUM type for DB-level enforcement in PostgreSQL
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE users ALTER COLUMN status TYPE user_status USING status::user_status");
        }

        // FK constraints
        Schema::table('users', function (Blueprint $table) {
            $table->foreign('role_id')
                ->references('id')->on('roles')
                ->onDelete('restrict');

            // faculties and departments tables do not exist yet in this migration batch;
            // FKs are added in phase 1.0.3. The columns are present now.
        });

        // Re-create sessions and password_reset_tokens (dropped above)
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestampTz('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
