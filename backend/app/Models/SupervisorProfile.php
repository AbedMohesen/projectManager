<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Model representing a supervisor's academic profile and capacity.
 * Source: Database Schema §14, FR-05, FR-06, FR-07.
 */
class SupervisorProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'capacity',
        'bio',
        'is_accepting_registrations',
    ];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'is_accepting_registrations' => 'boolean',
        ];
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(
            Tag::class,
            'supervisor_profile_tag',
            'supervisor_profile_id',
            'tag_id'
        )->withPivot('created_at');
    }

    public function capacityHistories(): HasMany
    {
        return $this->hasMany(SupervisorCapacityHistory::class)->orderByDesc('created_at');
    }

    public function registrations(): HasMany
    {
        return $this->hasMany(SupervisorRegistration::class, 'supervisor_id');
    }

    public function activeRegistrations(): HasMany
    {
        return $this->hasMany(SupervisorRegistration::class, 'supervisor_id')->where('status', 'active');
    }

    public function waitlists(): HasMany
    {
        return $this->hasMany(Waitlist::class, 'supervisor_id');
    }

    // ─── Scopes ───────────────────────────────────────────────────────────────

    public function scopeAccepting(Builder $query): Builder
    {
        return $query->where('is_accepting_registrations', true);
    }

    public function scopeWithTag(Builder $query, int|string $tagId): Builder
    {
        return $query->whereHas('tags', function (Builder $q) use ($tagId) {
            $q->where('tags.id', $tagId);
        });
    }

    public function scopeInDepartment(Builder $query, int|string $departmentId): Builder
    {
        return $query->whereHas('user', function (Builder $q) use ($departmentId) {
            $q->where('department_id', $departmentId);
        });
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (blank($term)) {
            return $query;
        }

        return $query->where(function (Builder $q) use ($term) {
            $q->where('bio', 'like', "%{$term}%")
                ->orWhereHas('user', function (Builder $userQuery) use ($term) {
                    $userQuery->where('name', 'like', "%{$term}%");
                })
                ->orWhereHas('tags', function (Builder $tagQuery) use ($term) {
                    $tagQuery->where('name', 'like', "%{$term}%");
                });
        });
    }

    public function teams(): HasMany
    {
        return $this->hasMany(Team::class, 'supervisor_id');
    }

    public function evaluations(): HasMany
    {
        return $this->hasMany(Evaluation::class, 'evaluator_id');
    }

    public function meetings(): HasMany
    {
        return $this->hasMany(Meeting::class, 'supervisor_id');
    }
}
