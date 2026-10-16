<?php

namespace App\Models;

use App\Enums\EvaluationType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Stage extends Model
{
    use HasFactory;

    protected $fillable = [
        'stage_template_id',
        'team_id',
        'name',
        'description',
        'due_at',
        'weight',
        'evaluation_type',
        'is_locked',
        'locked_at',
    ];

    protected $casts = [
        'due_at'          => 'datetime',
        'locked_at'       => 'datetime',
        'weight'          => 'decimal:2',
        'is_locked'       => 'boolean',
        'evaluation_type' => EvaluationType::class,
    ];

    public function template(): BelongsTo
    {
        return $this->belongsTo(StageTemplate::class, 'stage_template_id');
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function deadlineExtensions(): HasMany
    {
        return $this->hasMany(StageDeadlineExtension::class)->orderByDesc('created_at');
    }

    public function latestDeadlineExtension(): HasOne
    {
        return $this->hasOne(StageDeadlineExtension::class)->latestOfMany();
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }

    public function submission(): HasOne
    {
        return $this->hasOne(Submission::class)->latestOfMany();
    }

    public function evaluation(): HasOne
    {
        return $this->hasOne(Evaluation::class);
    }
}
