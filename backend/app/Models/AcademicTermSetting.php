<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * AcademicTermSetting model holding configurable parameters for an academic term.
 * Source: Database Schema §5.1.
 *
 * @property int $id
 * @property int $academic_term_id
 * @property int $team_size
 * @property \Carbon\Carbon|null $registration_opens_at
 * @property \Carbon\Carbon|null $registration_closes_at
 * @property \Carbon\Carbon|null $team_formation_opens_at
 * @property \Carbon\Carbon|null $team_formation_closes_at
 */
class AcademicTermSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'team_size',
        'registration_opens_at',
        'registration_closes_at',
        'team_formation_opens_at',
        'team_formation_closes_at',
    ];

    protected $casts = [
        'academic_term_id'          => 'integer',
        'team_size'                 => 'integer',
        'registration_opens_at'     => 'datetime',
        'registration_closes_at'    => 'datetime',
        'team_formation_opens_at'   => 'datetime',
        'team_formation_closes_at'  => 'datetime',
    ];

    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class);
    }
}
