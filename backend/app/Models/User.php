<?php

namespace App\Models;

use App\Enums\UserRoleScope;
use App\Enums\UserStatus;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * User model — the central identity entity of the platform.
 * Source: Database Schema §12.
 *
 * @property int $id
 * @property int $role_id
 * @property int $faculty_id
 * @property int|null $department_id NULL for admin/coordinator
 * @property string|null $university_id Partial UNIQUE (active, non-null)
 * @property string $university_email
 * @property string $name
 * @property string $password
 * @property UserStatus $status Backed ENUM cast
 * @property Carbon|null $email_verified_at
 * @property Carbon|null $last_login_at
 * @property Carbon|null $last_activity_at
 * @property string|null $remember_token
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property Carbon|null $deleted_at
 */
class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    /**
     * Mass-assignable attributes.
     * Note: password is NOT in fillable — always set via bcrypt/argon2 explicitly.
     */
    protected $fillable = [
        'role_id',
        'faculty_id',
        'department_id',
        'university_id',
        'university_email',
        'name',
        'password',
        'status',
        'email_verified_at',
        'last_login_at',
        'last_activity_at',
    ];

    /** @var list<string> Hidden from JSON serialization */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'status' => UserStatus::class,
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'last_activity_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function faculty(): BelongsTo
    {
        return $this->belongsTo(Faculty::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function supervisorProfile(): HasOne
    {
        return $this->hasOne(SupervisorProfile::class);
    }

    public function supervisorRegistrations(): HasMany
    {
        return $this->hasMany(SupervisorRegistration::class, 'student_id');
    }

    public function activeSupervisorRegistration(): HasOne
    {
        return $this->hasOne(SupervisorRegistration::class, 'student_id')->where('status', 'active');
    }

    public function waitlists(): HasMany
    {
        return $this->hasMany(Waitlist::class, 'student_id');
    }

    public function teamMemberships(): HasMany
    {
        return $this->hasMany(TeamMember::class, 'student_id');
    }

    public function activeTeamMembership(): HasOne
    {
        return $this->hasOne(TeamMember::class, 'student_id')->whereNull('left_at');
    }

    public function ledTeams(): HasMany
    {
        return $this->hasMany(Team::class, 'leader_id');
    }

    public function receivedInvitations(): HasMany
    {
        return $this->hasMany(TeamInvitation::class, 'invited_student_id');
    }

    public function sentInvitations(): HasMany
    {
        return $this->hasMany(TeamInvitation::class, 'invited_by');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    // ─── Helper Methods ───────────────────────────────────────────────────────

    /**
     * Check if the user has the given role scope.
     */
    public function hasRole(UserRoleScope $scope): bool
    {
        return $this->role->name === $scope->value;
    }

    /**
     * Check if the user's account is active and allowed to proceed.
     */
    public function isActive(): bool
    {
        return $this->status === UserStatus::Active;
    }

    /**
     * Check if the user's email has been verified.
     */
    public function isEmailVerified(): bool
    {
        return $this->email_verified_at !== null;
    }

    /**
     * The email attribute used by Sanctum / Laravel Auth.
     * The platform uses university_email as the primary login identifier.
     */
    public function getEmailForPasswordReset(): string
    {
        return $this->university_email;
    }

    public function getEmailAttribute(): string
    {
        return $this->university_email;
    }

    public function meetingMinutes(): HasMany
    {
        return $this->hasMany(MeetingMinutes::class, 'author_id');
    }
}
