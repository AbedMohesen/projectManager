<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StageDeadlineExtension extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'stage_id',
        'old_due_at',
        'new_due_at',
        'extended_by',
        'reason',
        'created_at',
    ];

    protected $casts = [
        'old_due_at' => 'datetime',
        'new_due_at' => 'datetime',
        'created_at' => 'datetime',
    ];

    public function stage(): BelongsTo
    {
        return $this->belongsTo(Stage::class);
    }

    public function extendedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'extended_by');
    }
}
