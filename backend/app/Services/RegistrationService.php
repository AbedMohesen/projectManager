<?php

namespace App\Services;

use App\Enums\RegistrationStatus;
use App\Enums\WaitlistStatus;
use App\Exceptions\AlreadyRegisteredException;
use App\Exceptions\CapacityExceededException;
use App\Exceptions\RegistrationPeriodClosedException;
use App\Exceptions\SupervisorNotAcceptingException;
use App\Models\AcademicTerm;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\User;
use App\Models\Waitlist;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class RegistrationService
{
    /**
     * Register a student with a supervisor profile within a transaction
     * enforcing Row-Level Locking (SELECT ... FOR UPDATE) to prevent race conditions.
     *
     * @throws RegistrationPeriodClosedException
     * @throws SupervisorNotAcceptingException
     * @throws AlreadyRegisteredException
     * @throws CapacityExceededException
     */
    public function registerStudent(User $student, SupervisorProfile $supervisorProfile): SupervisorRegistration
    {
        // 1. Verify active academic term & registration window
        $activeTerm = AcademicTerm::query()
            ->where('is_active', true)
            ->with('settings')
            ->first();

        if (! $activeTerm) {
            throw new RegistrationPeriodClosedException('لا يوجد فصل دراسي نشط حالياً للتسجيل.');
        }

        if ($activeTerm->settings) {
            $opensAt = $activeTerm->settings->registration_opens_at;
            $closesAt = $activeTerm->settings->registration_closes_at;
            $now = now();

            if ($opensAt && $now->lt($opensAt)) {
                throw new RegistrationPeriodClosedException('فترة التسجيل لم تبدأ بعد.');
            }

            if ($closesAt && $now->gt($closesAt)) {
                throw new RegistrationPeriodClosedException('انتهت فترة التسجيل المعتمدة لهذا الفصل.');
            }
        }

        // 2. Preliminary check on accepting registrations
        if (! $supervisorProfile->is_accepting_registrations) {
            throw new SupervisorNotAcceptingException('المشرف لا يستقبل طلبات تسجيل جديدة حالياً.');
        }

        // 3. Execute registration inside database transaction with row-level locking
        return DB::transaction(function () use ($student, $supervisorProfile, $activeTerm) {
            // Lock supervisor profile row to serialize concurrent registration requests
            $lockedSupervisor = SupervisorProfile::query()
                ->where('id', $supervisorProfile->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $lockedSupervisor->is_accepting_registrations) {
                throw new SupervisorNotAcceptingException('المشرف لا يستقبل طلبات تسجيل جديدة حالياً.');
            }

            // Check if student already has an active registration in this term (FR-09 / BR-08)
            $existing = SupervisorRegistration::query()
                ->where('student_id', $student->id)
                ->where('status', RegistrationStatus::Active)
                ->exists();

            if ($existing) {
                throw new AlreadyRegisteredException('أنت مسجل بالفعل لدى مشرف في هذا الفصل الدراسي.');
            }

            // Count currently active registrations for this supervisor in the active term
            $currentActiveCount = SupervisorRegistration::query()
                ->where('supervisor_id', $lockedSupervisor->id)
                ->where('academic_term_id', $activeTerm->id)
                ->where('status', RegistrationStatus::Active)
                ->count();

            // Strict capacity check under lock (FR-10 / FR-10أ)
            if ($currentActiveCount >= $lockedSupervisor->capacity) {
                throw new CapacityExceededException('عذراً، اكتملت المقاعد المتاحة لدى هذا المشرف.');
            }

            // Resolve any pending waitlist for this student if exists
            Waitlist::query()
                ->where('student_id', $student->id)
                ->where('academic_term_id', $activeTerm->id)
                ->where('status', WaitlistStatus::Pending)
                ->update([
                    'status'      => WaitlistStatus::Resolved,
                    'resolved_at' => now(),
                    'resolved_by' => $student->id,
                ]);

            // Create active registration
            return SupervisorRegistration::create([
                'student_id'       => $student->id,
                'supervisor_id'    => $lockedSupervisor->id,
                'academic_term_id' => $activeTerm->id,
                'status'           => RegistrationStatus::Active,
                'registered_at'    => now(),
            ]);
        });
    }

    /**
     * Cancel a student's active registration.
     */
    public function cancelRegistration(User $student): SupervisorRegistration
    {
        $registration = SupervisorRegistration::query()
            ->where('student_id', $student->id)
            ->where('status', RegistrationStatus::Active)
            ->firstOrFail();

        $registration->update([
            'status'       => RegistrationStatus::Cancelled,
            'cancelled_at' => now(),
        ]);

        return $registration;
    }

    /**
     * Get the student's active registration with supervisor details.
     */
    public function getActiveRegistration(User $student): ?SupervisorRegistration
    {
        return SupervisorRegistration::query()
            ->with([
                'supervisor.user.department',
                'supervisor.user.faculty',
                'academicTerm',
            ])
            ->where('student_id', $student->id)
            ->where('status', RegistrationStatus::Active)
            ->first();
    }

    /**
     * Find alternative available supervisors when capacity is full (FR-10ب).
     * Searches within the same department or faculty who have remaining capacity.
     */
    public function getAlternatives(SupervisorProfile $supervisorProfile): Collection
    {
        $activeTerm = AcademicTerm::query()->where('is_active', true)->first();
        $termId = $activeTerm?->id;

        $departmentId = $supervisorProfile->user->department_id;
        $facultyId = $supervisorProfile->user->faculty_id;

        return SupervisorProfile::query()
            ->with(['user.department', 'user.faculty'])
            ->withCount([
                'registrations as active_registrations_count' => function ($q) use ($termId) {
                    $q->where('status', RegistrationStatus::Active);
                    if ($termId) {
                        $q->where('academic_term_id', $termId);
                    }
                },
            ])
            ->where('id', '!=', $supervisorProfile->id)
            ->where('is_accepting_registrations', true)
            ->whereHas('user', function ($q) use ($departmentId, $facultyId) {
                if ($departmentId) {
                    $q->where('department_id', $departmentId);
                } elseif ($facultyId) {
                    $q->where('faculty_id', $facultyId);
                }
            })
            ->get()
            ->filter(function (SupervisorProfile $profile) {
                return $profile->active_registrations_count < $profile->capacity;
            })
            ->values();
    }

    /**
     * Add student to the supervisor's waitlist (FR-15 / DB Schema §21).
     */
    public function addToWaitlist(User $student, SupervisorProfile $supervisorProfile, string $reason = 'اكتملت سعة المشرف'): Waitlist
    {
        $activeTerm = AcademicTerm::query()->where('is_active', true)->first();

        if (! $activeTerm) {
            throw new RegistrationPeriodClosedException('لا يوجد فصل دراسي نشط حالياً.');
        }

        $existing = Waitlist::query()
            ->where('student_id', $student->id)
            ->where('academic_term_id', $activeTerm->id)
            ->where('status', WaitlistStatus::Pending)
            ->first();

        if ($existing) {
            return $existing;
        }

        return Waitlist::create([
            'student_id'       => $student->id,
            'supervisor_id'    => $supervisorProfile->id,
            'academic_term_id' => $activeTerm->id,
            'reason'           => $reason,
            'status'           => WaitlistStatus::Pending,
            'created_at'       => now(),
        ]);
    }

    /**
     * Get student's pending waitlist entry.
     */
    public function getActiveWaitlist(User $student): ?Waitlist
    {
        return Waitlist::query()
            ->with(['supervisor.user', 'academicTerm'])
            ->where('student_id', $student->id)
            ->where('status', WaitlistStatus::Pending)
            ->first();
    }
}
