<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Model representing the written minutes of a project meeting.
 * Source: Database Schema §41, FR-29, FR-29a, FR-29b, FR-29c.
 *
 * @property int $id
 * @property int $meeting_id
 * @property int $author_id
 * @property string $content
 * @property string|null $supervisor_note
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class MeetingMinutes extends Model
{
    use HasFactory;

    protected $table = 'meeting_minutes';

    protected $fillable = [
        'meeting_id',
        'author_id',
        'content',
        'supervisor_note',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function meeting(): BelongsTo
    {
        return $this->belongsTo(Meeting::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
