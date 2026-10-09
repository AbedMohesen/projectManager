<?php

namespace App\Models;

use App\Enums\RegistrationStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupervisorRegistration extends Model
{
    use HasFactory;

    protected $table = 'supervisor_registrations';

    protected $fillable = [
        'student_id',
        'supervisor_id',
        'academic_term_id',
        'status',
        'registered_at',
        'cancelled_at',
    ];

    protected $casts = [
        'status'        => RegistrationStatus::class,
        'registered_at' => 'datetime',
        'cancelled_at'  => 'datetime',
    ];

    /**
     * The student user who registered.
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    /**
     * The supervisor profile chosen by the student.
     */
    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(SupervisorProfile::class, 'supervisor_id');
    }

    /**
     * The academic term for this registration.
     */
    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class, 'academic_term_id');
    }
}
