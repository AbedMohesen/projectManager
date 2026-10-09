<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Graduation Project Platform v1.3 §24.
     */
    public function up(): void
    {
        Schema::create('team_members', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('team_id');
            $table->unsignedBigInteger('student_id');
            $table->timestampTz('joined_at');
            $table->timestampTz('left_at')->nullable();
            $table->timestampsTz();

            $table->foreign('team_id')
                ->references('id')->on('teams')
                ->onDelete('restrict');

            $table->foreign('student_id')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->index(['team_id', 'left_at'], 'idx_team_members_team_active');
        });

        // Partial unique indexes: A student can only be an active member of one team at a time
        DB::statement('CREATE UNIQUE INDEX uq_active_team_member_student ON team_members (student_id) WHERE left_at IS NULL');
        DB::statement('CREATE UNIQUE INDEX uq_active_team_member_team_student ON team_members (team_id, student_id) WHERE left_at IS NULL');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('team_members');
    }
};
