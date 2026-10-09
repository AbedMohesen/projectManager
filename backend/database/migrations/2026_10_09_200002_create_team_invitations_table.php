<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Graduation Project Platform v1.3 §26.
     */
    public function up(): void
    {
        Schema::create('team_invitations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('team_id');
            $table->unsignedBigInteger('invited_student_id');
            $table->unsignedBigInteger('invited_by');
            $table->string('status')->default('pending');
            $table->timestampTz('responded_at')->nullable();
            $table->timestampsTz();

            $table->foreign('team_id')
                ->references('id')->on('teams')
                ->onDelete('restrict');

            $table->foreign('invited_student_id')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->foreign('invited_by')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->index(['invited_student_id', 'status'], 'idx_team_invitations_student_status');
        });

        // Partial unique index: Prevent duplicate pending invitations to the same student for the same team
        DB::statement("CREATE UNIQUE INDEX uq_pending_team_invitation ON team_invitations (team_id, invited_student_id) WHERE status = 'pending'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('team_invitations');
    }
};
