<?php

namespace App\Models;

use App\Enums\UserRoleScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Role model — represents one of the 5 platform roles.
 * Source: Database Schema §7.
 *
 * @property int    $id
 * @property string $name         One of: student, team_leader, supervisor, coordinator, admin
 * @property string $display_name Human-readable label
 */
class Role extends \Illuminate\Database\Eloquent\Model
{
    use HasFactory;

    protected $fillable = ['name', 'display_name'];

    /**
     * Users who hold this role as their primary role.
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * Permissions granted to this role.
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions')
            ->withPivot('created_at')
            ->withTimestamps();
    }

    /**
     * Check if this role matches a given scope.
     */
    public function isScope(UserRoleScope $scope): bool
    {
        return $this->name === $scope->value;
    }
}
