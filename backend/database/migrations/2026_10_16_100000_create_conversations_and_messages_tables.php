<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Database Schema §37 & §38 (FR-27, FR-27a, FR-27b).
     */
    public function up(): void
    {
        // Table 37: conversations
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')
                ->unique('uq_conversations_team_id')
                ->constrained('teams')
                ->onDelete('restrict');
            $table->string('status', 30)->default('active');
            $table->timestampTz('archived_at')->nullable();
            $table->timestampsTz();
        });

        // Table 38: messages
        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')
                ->constrained('conversations')
                ->onDelete('restrict');
            $table->foreignId('sender_id')
                ->constrained('users')
                ->onDelete('restrict');
            $table->text('body');
            $table->timestampsTz();

            $table->index(['conversation_id', 'created_at'], 'idx_messages_conversation_created');
        });

        // Check constraint: length(btrim(body)) > 0 (supported in PostgreSQL)
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE messages ADD CONSTRAINT chk_messages_body_not_empty CHECK (length(btrim(body)) > 0);');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('messages');
        Schema::dropIfExists('conversations');
    }
};
