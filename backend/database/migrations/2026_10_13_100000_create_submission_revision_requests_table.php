<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Graduation Project Platform v1.3 §34, §35 (FR-23, US-024).
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("DO $$ BEGIN
                CREATE TYPE revision_request_status AS ENUM ('open', 'resolved', 'cancelled');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;");
        }

        Schema::create('submission_revision_requests', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('submission_id');
            $table->unsignedBigInteger('requested_by');
            $table->text('notes');
            $table->string('status', 30)->default('open');
            $table->timestampTz('resolved_at')->nullable();
            $table->timestampsTz();

            $table->foreign('submission_id')
                ->references('id')->on('submissions')
                ->onDelete('restrict');

            $table->foreign('requested_by')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->index(['submission_id', 'status'], 'idx_revision_requests_submission_status');
            $table->index(['requested_by', 'created_at'], 'idx_revision_requests_requested_by_created');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('submission_revision_requests');

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP TYPE IF EXISTS revision_request_status');
        }
    }
};
