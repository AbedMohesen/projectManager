<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Evaluations Table Migration (Phase 1.1.4, FR-24, FR-25, FR-26, Schema §36).
 * Stores stage-level evaluations and grades performed solely by the team supervisor.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evaluations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('stage_id');
            $table->unsignedBigInteger('team_id');
            $table->unsignedBigInteger('evaluator_id');
            $table->string('status', 30)->default('draft');
            $table->decimal('score_numeric', 5, 2)->nullable();
            $table->boolean('pass_fail')->nullable();
            $table->text('comments')->nullable();
            $table->timestampTz('approved_at')->nullable();
            $table->timestampsTz();

            $table->foreign('stage_id')
                ->references('id')->on('stages')
                ->onDelete('restrict');

            $table->foreign('team_id')
                ->references('id')->on('teams')
                ->onDelete('restrict');

            $table->foreign('evaluator_id')
                ->references('id')->on('supervisor_profiles')
                ->onDelete('restrict');

            $table->unique(['stage_id', 'team_id'], 'uq_evaluations_stage_team');
            $table->index(['evaluator_id', 'status'], 'idx_evaluations_evaluator_status');
            $table->index('team_id', 'idx_evaluations_team');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE evaluations ADD CONSTRAINT chk_evaluations_score CHECK (score_numeric IS NULL OR (score_numeric >= 0 AND score_numeric <= 100))');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluations');
    }
};
