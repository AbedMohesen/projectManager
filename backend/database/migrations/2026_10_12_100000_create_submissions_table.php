<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Graduation Project Platform v1.3 §31.
     */
    public function up(): void
    {
        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('stage_id');
            $table->unsignedBigInteger('team_id');
            $table->unsignedBigInteger('submitted_by');
            $table->string('status', 30)->default('submitted');
            $table->timestampTz('submitted_at')->nullable();
            $table->boolean('is_late')->default(false);
            $table->text('text_content')->nullable();
            $table->text('external_url')->nullable();
            $table->timestampsTz();

            $table->foreign('stage_id')
                ->references('id')->on('stages')
                ->onDelete('restrict');

            $table->foreign('team_id')
                ->references('id')->on('teams')
                ->onDelete('restrict');

            $table->foreign('submitted_by')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->unique(['stage_id', 'team_id'], 'uq_submissions_stage_team');
            $table->index(['team_id', 'stage_id'], 'idx_submissions_team_stage');
            $table->index('is_late', 'idx_submissions_late');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('submissions');
    }
};
