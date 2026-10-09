<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Creates academic_terms and academic_term_settings tables.
 * Source: Database Schema §5, §5.1.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_terms', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255);
            $table->timestampTz('starts_at');
            $table->timestampTz('ends_at');
            $table->boolean('is_active')->default(false);
            $table->timestampsTz();

            $table->index(['starts_at', 'ends_at'], 'idx_academic_terms_dates');
        });

        Schema::create('academic_term_settings', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('academic_term_id')->unique();
            $table->integer('team_size')->default(5);
            $table->timestampTz('registration_opens_at')->nullable();
            $table->timestampTz('registration_closes_at')->nullable();
            $table->timestampTz('team_formation_opens_at')->nullable();
            $table->timestampTz('team_formation_closes_at')->nullable();
            $table->timestampsTz();

            $table->foreign('academic_term_id')
                ->references('id')->on('academic_terms')
                ->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_term_settings');
        Schema::dropIfExists('academic_terms');
    }
};
