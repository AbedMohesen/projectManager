<?php

namespace App\Models;

use App\Enums\SubmissionVersionKind;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class SubmissionVersion extends Model
{
    use HasFactory, SoftDeletes;

    const UPDATED_AT = null;

    protected $fillable = [
        'submission_id',
        'version_number',
        'kind',
        'storage_disk',
        'storage_key',
        'original_filename',
        'mime_type',
        'size_bytes',
        'sha256',
        'created_by',
        'created_at',
    ];

    protected $casts = [
        'kind'           => SubmissionVersionKind::class,
        'version_number' => 'integer',
        'size_bytes'     => 'integer',
        'created_at'     => 'datetime',
        'deleted_at'     => 'datetime',
    ];

    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
