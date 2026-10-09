<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Permission model — a granular action gate.
 * Source: Database Schema §8.
 *
 * @property int         $id
 * @property string      $name        e.g. "submissions.create", "teams.lock"
 * @property string|null $description
 */
class Permission extends \Illuminate\Database\Eloquent\Model
{
    use HasFactory;

    protected $fillable = ['name', 'description'];

    /**
     * Roles that have this permission.
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_permissions')
            ->withPivot('created_at')
            ->withTimestamps();
    }
}
