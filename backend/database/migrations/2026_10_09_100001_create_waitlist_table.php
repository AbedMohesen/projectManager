<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Table: waitlist (Database Schema §21)
     */
    public function up(): void
    {
        Schema::create('waitlist', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')
                ->constrained('users')
                ->restrictOnDelete();
            $table->foreignId('supervisor_id')
                ->constrained('supervisor_profiles')
                ->restrictOnDelete();
            $table->foreignId('academic_term_id')
                ->constrained('academic_terms')
                ->restrictOnDelete();
            $table->string('reason', 100);
            $table->string('status', 30)->default('pending');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('resolved_at')->nullable();
            $table->foreignId('resolved_by')
                ->nullable()
                ->constrained('users')
                ->restrictOnDelete();

            // Fast lookup indexes
            $table->index(['supervisor_id', 'status'], 'idx_waitlist_supervisor_status');
            $table->index(['status', 'created_at'], 'idx_waitlist_status_created');
        });

        // Partial Unique Index: Only one 'pending' waitlist per student per term
        DB::statement("CREATE UNIQUE INDEX uq_waitlist_pending_student_term ON waitlist (student_id, academic_term_id) WHERE status = 'pending';");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS uq_waitlist_pending_student_term;');
        Schema::dropIfExists('waitlist');
    }
};
