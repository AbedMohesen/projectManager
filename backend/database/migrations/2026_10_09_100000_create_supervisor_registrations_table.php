<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Table: supervisor_registrations (Database Schema §19)
     */
    public function up(): void
    {
        Schema::create('supervisor_registrations', function (Blueprint $table) {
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
            $table->string('status', 30)->default('active');
            $table->timestamp('registered_at');
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            // Unique registration per student, supervisor, and term
            $table->unique(
                ['student_id', 'supervisor_id', 'academic_term_id'],
                'uq_registration_student_supervisor_term'
            );

            // Fast lookup indexes
            $table->index(['supervisor_id', 'status'], 'idx_registrations_supervisor_status');
            $table->index(['academic_term_id', 'status'], 'idx_registrations_term_status');
        });

        // Partial Unique Index: Only one 'active' registration per student (FR-09 / BR-08)
        DB::statement("CREATE UNIQUE INDEX uq_active_student_registration ON supervisor_registrations (student_id) WHERE status = 'active';");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS uq_active_student_registration;');
        Schema::dropIfExists('supervisor_registrations');
    }
};
