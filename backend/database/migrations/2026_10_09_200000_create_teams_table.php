<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Graduation Project Platform v1.3 §23.
     */
    public function up(): void
    {
        Schema::create('teams', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('academic_term_id');
            $table->unsignedBigInteger('supervisor_id');
            $table->unsignedBigInteger('leader_id')->nullable();
            $table->string('name')->nullable();
            $table->integer('team_size_limit')->default(5);
            $table->string('status')->default('forming');
            $table->timestampTz('locked_at')->nullable();
            $table->timestampTz('closed_at')->nullable();
            $table->timestampsTz();

            $table->foreign('academic_term_id')
                ->references('id')->on('academic_terms')
                ->onDelete('restrict');

            $table->foreign('supervisor_id')
                ->references('id')->on('supervisor_profiles')
                ->onDelete('restrict');

            $table->foreign('leader_id')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->index(['supervisor_id', 'status'], 'idx_teams_supervisor_status');
            $table->index(['academic_term_id', 'status'], 'idx_teams_term_status');
            $table->index('leader_id', 'idx_teams_leader_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('teams');
    }
};
