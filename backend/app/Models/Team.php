<?php

namespace App\Models;

use App\Enums\TeamStatus;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Team model representing student graduation project teams.
 * Schema reference: Database Schema §23.
 *
 * @property int $id
 * @property int $academic_term_id
 * @property int $supervisor_id
 * @property int|null $leader_id
 * @property string|null $name
 * @property int $team_size_limit
 * @property string $status
 * @property string|null $locked_at
 * @property string|null $closed_at
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Team extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'supervisor_id',
        'leader_id',
        'name',
        'team_size_limit',
        'status',
        'locked_at',
        'closed_at',
    ];

    protected $casts = [
        'locked_at' => 'datetime',
        'closed_at' => 'datetime',
        'team_size_limit' => 'integer',
    ];

    /**
     * Active academic term of the team.
     */
    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    /**
     * Supervisor assigned to this team.
     */
    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(SupervisorProfile::class, 'supervisor_id');
    }

    /**
     * Team leader (student).
     */
    public function leader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'leader_id');
    }

    /**
     * Active team members (where left_at IS NULL).
     */
    public function members(): HasMany
    {
        return $this->hasMany(TeamMember::class)->whereNull('left_at');
    }

    /**
     * Alias for active team members.
     */
    public function activeMembers(): HasMany
    {
        return $this->members();
    }

    /**
     * All membership history (including former members).
     */
    public function allMembers(): HasMany
    {
        return $this->hasMany(TeamMember::class);
    }

    /**
     * Team invitations.
     */
    public function invitations(): HasMany
    {
        return $this->hasMany(TeamInvitation::class);
    }

    /**
     * Pending invitations.
     */
    public function pendingInvitations(): HasMany
    {
        return $this->hasMany(TeamInvitation::class)->where('status', 'pending');
    }

    /**
     * Check if team is locked.
     */
    public function isLocked(): bool
    {
        return $this->status === TeamStatus::Locked->value;
    }

    /**
     * Incomplete lock requests.
     */
    public function incompleteLockRequests(): HasMany
    {
        return $this->hasMany(IncompleteLockRequest::class, 'team_id');
    }

    public function latestIncompleteLockRequest()
    {
        return $this->hasOne(IncompleteLockRequest::class, 'team_id')->latestOfMany();
    }

    /**
     * Operational project stages.
     */
    public function stages(): HasMany
    {
        return $this->hasMany(Stage::class)->orderBy('due_at');
    }

    /**
     * Check if team is forming.
     */
    public function isForming(): bool
    {
        return $this->status === TeamStatus::Forming->value;
    }

    /**
     * Team stage submissions.
     */
    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }

    /**
     * Team stage evaluations (FR-24, FR-25, FR-26).
     */
    public function evaluations(): HasMany
    {
        return $this->hasMany(Evaluation::class);
    }

    /**
     * Dedicated team conversation channel (FR-27, one-to-one).
     */
    public function conversation(): HasOne
    {
        return $this->hasOne(Conversation::class);
    }

    /**
     * Team meetings scheduled by supervisor (FR-28).
     */
    public function meetings(): HasMany
    {
        return $this->hasMany(Meeting::class);
    }
}
