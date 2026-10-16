<?php

namespace App\Models;

use App\Enums\EvaluationType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StageTemplate extends Model
{
    use HasFactory;

    protected $fillable = [
        'faculty_id',
        'department_id',
        'academic_term_id',
        'name',
        'evaluation_type',
        'is_active',
        'stages_data',
    ];

    protected $casts = [
        'is_active'       => 'boolean',
        'stages_data'     => 'array',
        'evaluation_type' => EvaluationType::class,
    ];

    public function faculty(): BelongsTo
    {
        return $this->belongsTo(Faculty::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    public function stages(): HasMany
    {
        return $this->hasMany(Stage::class);
    }
}
