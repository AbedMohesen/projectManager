<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * AcademicTerm model representing a university term/semester.
 * Source: Database Schema §5.
 *
 * @property int    $id
 * @property string $name
 * @property \Carbon\Carbon $starts_at
 * @property \Carbon\Carbon $ends_at
 * @property bool   $is_active
 */
class AcademicTerm extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'starts_at',
        'ends_at',
        'is_active',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at'   => 'datetime',
        'is_active' => 'boolean',
    ];

    /**
     * Settings attached to this term.
     */
    public function settings(): HasOne
    {
        return $this->hasOne(AcademicTermSetting::class);
    }

    /**
     * Preapproved student IDs registered for this term.
     */
    public function preapprovedStudentIds(): HasMany
    {
        return $this->hasMany(PreapprovedStudentId::class);
    }

    /**
     * Scope a query to only include active terms.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }
}
