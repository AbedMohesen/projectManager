<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stage Templates Migration (Phase 1.1.1, FR-18).
 * Defines templates for project milestones and deadlines at faculty/department/term level.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stage_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('faculty_id')->constrained('faculties')->restrictOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('departments')->restrictOnDelete();
            $table->foreignId('academic_term_id')->constrained('academic_terms')->restrictOnDelete();
            $table->string('name');
            $table->string('evaluation_type', 50)->default('pass_fail'); // 'pass_fail' or 'numeric'
            $table->boolean('is_active')->default(true);
            $table->json('stages_data')->nullable(); // Blueprint items for milestones
            $table->timestamps();

            $table->index(['faculty_id', 'department_id', 'academic_term_id'], 'idx_stage_templates_scope_term');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stage_templates');
    }
};
