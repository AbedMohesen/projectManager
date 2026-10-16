<?php

namespace App\Models;

use App\Enums\EvaluationStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Stage Evaluation Model (Database Schema §36, FR-24, FR-25, FR-26).
 *
 * @property int $id
 * @property int $stage_id
 * @property int $team_id
 * @property int $evaluator_id
 * @property EvaluationStatus $status
 * @property float|null $score_numeric
 * @property bool|null $pass_fail
 * @property string|null $comments
 * @property \Carbon\Carbon|null $approved_at
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class Evaluation extends Model
{
    use HasFactory;

    protected $fillable = [
        'stage_id',
        'team_id',
        'evaluator_id',
        'status',
        'score_numeric',
        'pass_fail',
        'comments',
        'approved_at',
    ];

    protected $casts = [
        'status'        => EvaluationStatus::class,
        'score_numeric' => 'decimal:2',
        'pass_fail'     => 'boolean',
        'approved_at'   => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function stage(): BelongsTo
    {
        return $this->belongsTo(Stage::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function evaluator(): BelongsTo
    {
        return $this->belongsTo(SupervisorProfile::class, 'evaluator_id');
    }

    // ─── Scopes & Helpers ─────────────────────────────────────────────────────

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', EvaluationStatus::Approved->value);
    }

    public function scopeDraft(Builder $query): Builder
    {
        return $query->where('status', EvaluationStatus::Draft->value);
    }

    public function isApproved(): bool
    {
        return $this->status === EvaluationStatus::Approved;
    }

    public function isDraft(): bool
    {
        return $this->status === EvaluationStatus::Draft;
    }
}
