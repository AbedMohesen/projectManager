<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Department model representing an academic department within a faculty.
 * Source: Database Schema §4.
 *
 * @property int    $id
 * @property int    $faculty_id
 * @property string $name
 * @property string $code
 * @property bool   $is_active
 */
class Department extends Model
{
    use HasFactory;

    protected $fillable = [
        'faculty_id',
        'name',
        'code',
        'is_active',
    ];

    protected $casts = [
        'faculty_id' => 'integer',
        'is_active'   => 'boolean',
    ];

    /**
     * Parent faculty.
     */
    public function faculty(): BelongsTo
    {
        return $this->belongsTo(Faculty::class);
    }

    /**
     * Users belonging to this department.
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
