<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stage Deadline Extensions Migration (Phase 1.1.1, FR-20أ, US-056).
 * Preserves audit history of official deadline extensions granted by coordinator.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stage_deadline_extensions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stage_id')->constrained('stages')->restrictOnDelete();
            $table->timestamp('old_due_at');
            $table->timestamp('new_due_at');
            $table->foreignId('extended_by')->constrained('users')->restrictOnDelete();
            $table->text('reason')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['stage_id', 'created_at'], 'idx_stage_deadline_extensions_stage_created');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stage_deadline_extensions');
    }
};
