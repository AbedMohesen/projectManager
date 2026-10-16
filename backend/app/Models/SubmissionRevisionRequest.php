<?php

namespace App\Models;

use App\Enums\RevisionRequestStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubmissionRevisionRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'submission_id',
        'requested_by',
        'notes',
        'status',
        'resolved_at',
    ];

    protected $casts = [
        'status'      => RevisionRequestStatus::class,
        'resolved_at' => 'datetime',
    ];

    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }

    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }
}
