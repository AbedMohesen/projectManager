<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Implements FR-16أ, US-012, US-013, BR-11.
     */
    public function up(): void
    {
        Schema::create('incomplete_lock_requests', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('team_id');
            $table->unsignedBigInteger('supervisor_id');
            $table->unsignedBigInteger('requested_by');
            $table->text('reason')->nullable();
            $table->string('status', 50)->default('pending'); // pending, approved, rejected
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->timestampTz('reviewed_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestampsTz();

            $table->foreign('team_id')
                ->references('id')->on('teams')
                ->onDelete('cascade');

            $table->foreign('supervisor_id')
                ->references('id')->on('supervisor_profiles')
                ->onDelete('restrict');

            $table->foreign('requested_by')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->foreign('reviewed_by')
                ->references('id')->on('users')
                ->onDelete('set null');

            $table->index(['supervisor_id', 'status'], 'idx_incomplete_locks_sup_status');
            $table->index('status', 'idx_incomplete_locks_status');
            $table->index('team_id', 'idx_incomplete_locks_team');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('incomplete_lock_requests');
    }
};
