<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Faculty model representing an academic faculty within the university.
 * Source: Database Schema §3.
 *
 * @property int    $id
 * @property string $name
 * @property string $code
 * @property bool   $is_active
 */
class Faculty extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * Departments belonging to this faculty.
     */
    public function departments(): HasMany
    {
        return $this->hasMany(Department::class);
    }

    /**
     * Users affiliated with this faculty.
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * Preapproved student IDs registered under this faculty.
     */
    public function preapprovedStudentIds(): HasMany
    {
        return $this->hasMany(PreapprovedStudentId::class);
    }
}
