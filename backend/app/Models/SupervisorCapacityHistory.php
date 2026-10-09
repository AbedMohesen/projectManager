<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Model representing audit history of supervisor student capacity adjustments.
 * Source: Database Schema §17, FR-07, US-080.
 */
class SupervisorCapacityHistory extends Model
{
    use HasFactory;

    // Table has created_at only (no updated_at)
    const UPDATED_AT = null;

    protected $fillable = [
        'supervisor_profile_id',
        'old_capacity',
        'new_capacity',
        'changed_by',
    ];

    protected function casts(): array
    {
        return [
            'old_capacity' => 'integer',
            'new_capacity' => 'integer',
            'created_at'   => 'datetime',
        ];
    }

    public function supervisorProfile(): BelongsTo
    {
        return $this->belongsTo(SupervisorProfile::class);
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
