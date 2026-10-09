<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * PreapprovedStudentId model — admin-uploaded whitelist for student registration.
 * Source: Database Schema §13, FR-04أ, FR-34.
 *
 * @property int         $id
 * @property string      $university_id
 * @property int         $faculty_id
 * @property int|null    $department_id
 * @property int         $academic_term_id
 * @property int         $uploaded_by
 */
class PreapprovedStudentId extends Model
{
    use HasFactory;

    protected $table = 'preapproved_student_ids';

    protected $fillable = [
        'university_id',
        'faculty_id',
        'department_id',
        'academic_term_id',
        'uploaded_by',
    ];

    /**
     * Admin who uploaded this entry.
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    // faculty, department, academic_term relationships will be added in 1.0.3.
}
