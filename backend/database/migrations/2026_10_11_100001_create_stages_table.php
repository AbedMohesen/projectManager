<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stages Migration (Phase 1.1.1, FR-18, FR-20).
 * Represents an operational milestone stage instantiated on a specific project team.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stage_template_id')->constrained('stage_templates')->restrictOnDelete();
            $table->foreignId('team_id')->constrained('teams')->restrictOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->timestamp('due_at');
            $table->decimal('weight', 5, 2)->nullable();
            $table->string('evaluation_type', 50)->default('pass_fail');
            $table->boolean('is_locked')->default(false);
            $table->timestamp('locked_at')->nullable();
            $table->timestamps();

            $table->index(['team_id', 'due_at'], 'idx_stages_team_due');
            $table->index('due_at', 'idx_stages_due_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stages');
    }
};
