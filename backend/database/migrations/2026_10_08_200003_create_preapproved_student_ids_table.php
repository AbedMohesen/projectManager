<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Creates preapproved_student_ids table.
 * Source: Database Schema §13.
 *
 * Stores the pre-approved list uploaded by admin for student self-registration
 * verification (FR-04أ, FR-34). Linked to academic_term but the FK to
 * academic_terms is deferred to phase 1.0.3 when that table is created.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('preapproved_student_ids', function (Blueprint $table) {
            $table->id();
            $table->string('university_id', 100);        // Approved university ID
            $table->unsignedBigInteger('faculty_id');    // FK added in 1.0.3
            $table->unsignedBigInteger('department_id')->nullable(); // Optional precision
            $table->unsignedBigInteger('academic_term_id'); // FK added in 1.0.3
            $table->unsignedBigInteger('uploaded_by');   // Admin who uploaded

            $table->timestampsTz();

            // Composite unique: one entry per university_id per term
            $table->unique(['academic_term_id', 'university_id'], 'uq_preapproved_student_ids_term_university');

            // Performance index
            $table->index(['faculty_id', 'department_id'], 'idx_preapproved_student_ids_faculty_department');

            // FK to users (uploaded_by) — available now
            $table->foreign('uploaded_by')
                ->references('id')->on('users')
                ->onDelete('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('preapproved_student_ids');
    }
};
