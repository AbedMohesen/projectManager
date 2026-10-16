<?php

namespace App\Models;

use App\Enums\SubmissionStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Submission extends Model
{
    use HasFactory;

    protected $fillable = [
        'stage_id',
        'team_id',
        'submitted_by',
        'status',
        'submitted_at',
        'is_late',
        'text_content',
        'external_url',
    ];

    protected $casts = [
        'status'       => SubmissionStatus::class,
        'submitted_at' => 'datetime',
        'is_late'      => 'boolean',
    ];

    public function stage(): BelongsTo
    {
        return $this->belongsTo(Stage::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function submittedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function versions(): HasMany
    {
        return $this->hasMany(SubmissionVersion::class)->orderBy('version_number');
    }

    public function originalVersion(): HasOne
    {
        return $this->hasOne(SubmissionVersion::class)->where('kind', 'original');
    }

    public function latestVersion(): HasOne
    {
        return $this->hasOne(SubmissionVersion::class)->where('kind', 'latest');
    }

    public function revisionRequests(): HasMany
    {
        return $this->hasMany(SubmissionRevisionRequest::class)->orderByDesc('created_at');
    }

    public function latestRevisionRequest(): HasOne
    {
        return $this->hasOne(SubmissionRevisionRequest::class)->latestOfMany();
    }

    public function openRevisionRequest(): HasOne
    {
        return $this->hasOne(SubmissionRevisionRequest::class)->where('status', 'open')->latestOfMany();
    }
}
