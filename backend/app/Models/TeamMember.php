<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * TeamMember model tracking team membership history.
 * Schema reference: Database Schema §24.
 *
 * @property int $id
 * @property int $team_id
 * @property int $student_id
 * @property \Carbon\Carbon $joined_at
 * @property \Carbon\Carbon|null $left_at
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class TeamMember extends Model
{
    use HasFactory;

    protected $fillable = [
        'team_id',
        'student_id',
        'joined_at',
        'left_at',
    ];

    protected $casts = [
        'joined_at' => 'datetime',
        'left_at'   => 'datetime',
    ];

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function isActive(): bool
    {
        return $this->left_at === null;
    }
}
