<?php

namespace App\Models;

use App\Enums\MeetingStatus;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Model representing a project team meeting scheduled by a supervisor.
 * Source: Database Schema §40, FR-28, FR-28a, FR-28b, FR-28c.
 *
 * @property int $id
 * @property int $team_id
 * @property int $supervisor_id
 * @property string $title
 * @property Carbon $starts_at
 * @property Carbon $ends_at
 * @property string|null $meeting_url
 * @property MeetingStatus|string $status
 * @property Carbon|null $cancelled_at
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Meeting extends Model
{
    use HasFactory;

    protected $fillable = [
        'team_id',
        'supervisor_id',
        'title',
        'starts_at',
        'ends_at',
        'meeting_url',
        'status',
        'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'status' => MeetingStatus::class,
        ];
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(SupervisorProfile::class, 'supervisor_id');
    }

    public function minutes(): HasOne
    {
        return $this->hasOne(MeetingMinutes::class);
    }

    // ─── Scopes & Helpers ─────────────────────────────────────────────────────

    public function isScheduled(): bool
    {
        return $this->status === MeetingStatus::Scheduled;
    }

    public function isCancelled(): bool
    {
        return $this->status === MeetingStatus::Cancelled;
    }

    public function isCompleted(): bool
    {
        return $this->status === MeetingStatus::Completed;
    }

    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where('status', MeetingStatus::Scheduled->value)
            ->where('starts_at', '>=', now())
            ->orderBy('starts_at', 'asc');
    }

    public function scopeForTeam(Builder $query, int $teamId): Builder
    {
        return $query->where('team_id', $teamId);
    }

    public function scopeForSupervisor(Builder $query, int $supervisorId): Builder
    {
        return $query->where('supervisor_id', $supervisorId);
    }
}
