<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Migration for tags table.
 * Source: Database Schema §15, FR-05, FR-06.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique('uq_tags_name');
            $table->timestampsTz();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tags');
    }
};
