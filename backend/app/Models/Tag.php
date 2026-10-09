<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Model representing research/project domain tags.
 * Source: Database Schema §15, FR-05, FR-06.
 */
class Tag extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
    ];

    /**
     * Supervisor profiles associated with this tag.
     */
    public function supervisorProfiles(): BelongsToMany
    {
        return $this->belongsToMany(
            SupervisorProfile::class,
            'supervisor_profile_tag',
            'tag_id',
            'supervisor_profile_id'
        )->withPivot('created_at');
    }
}
