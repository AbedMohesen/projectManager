<?php

namespace App\Models;

use App\Enums\TeamInvitationStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * TeamInvitation model representing invitations sent by team leaders to students.
 * Schema reference: Database Schema §26.
 *
 * @property int $id
 * @property int $team_id
 * @property int $invited_student_id
 * @property int $invited_by
 * @property string $status
 * @property \Carbon\Carbon|null $responded_at
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class TeamInvitation extends Model
{
    use HasFactory;

    protected $fillable = [
        'team_id',
        'invited_student_id',
        'invited_by',
        'status',
        'responded_at',
    ];

    protected $casts = [
        'responded_at' => 'datetime',
    ];

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function invitedStudent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_student_id');
    }

    public function invitedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }

    public function isPending(): bool
    {
        return $this->status === TeamInvitationStatus::Pending->value;
    }
}
