<?php

namespace App\Services;

use App\Enums\UserRoleScope;
use App\Enums\UserStatus;
use App\Http\Requests\RegisterRequest;
use App\Models\PreapprovedStudentId;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * AuthService — handles all authentication business logic.
 *
 * Separated from the controller to keep controllers thin and enable
 * unit-testing the registration/login flow independently.
 *
 * Source: FR-01 (login), FR-03 (self-registration), FR-04أ (ID verification).
 */
class AuthService
{
    /**
     * Register a new student account.
     *
     * Steps:
     *  1. Resolve the student role from DB.
     *  2. Verify university_id is in preapproved_student_ids for an active term.
     *  3. Create the user inside a transaction.
     *
     * @throws ValidationException if university_id is not pre-approved.
     */
    public function register(RegisterRequest $request): User
    {
        $data = $request->validated();

        // Resolve the student role
        $studentRole = Role::where('name', UserRoleScope::Student->value)->firstOrFail();

        // FR-04أ: university_id must be in the pre-approved list for any active term
        $isApproved = PreapprovedStudentId::where('university_id', $data['university_id'])
            ->where('faculty_id', $data['faculty_id'])
            ->exists();

        if (! $isApproved) {
            throw ValidationException::withMessages([
                'university_id' => 'الرقم الجامعي غير موجود في القائمة المعتمدة. يرجى التواصل مع إدارة الكلية.',
            ]);
        }

        return DB::transaction(function () use ($data, $studentRole): User {
            $user = User::create([
                'role_id'          => $studentRole->id,
                'faculty_id'       => $data['faculty_id'],
                'department_id'    => $data['department_id'] ?? null,
                'university_id'    => $data['university_id'],
                'university_email' => $data['university_email'],
                'name'             => $data['name'],
                'password'         => bcrypt($data['password']),
                'status'           => UserStatus::Pending->value, // Admin must activate
            ]);

            return $user->load('role');
        });
    }

    /**
     * Authenticate a user and issue a Sanctum token.
     *
     * @param string $universityEmail
     * @param string $password
     * @param string $deviceName Human-readable device label (for token name)
     * @return array{user: User, token: string}
     *
     * @throws ValidationException if credentials are wrong or account is not active.
     */
    public function login(string $universityEmail, string $password, string $deviceName = 'web'): array
    {
        $user = User::where('university_email', $universityEmail)->first();

        // Fail with a generic message to prevent email enumeration
        if (! $user || ! password_verify($password, $user->password)) {
            throw ValidationException::withMessages([
                'university_email' => 'بيانات الدخول غير صحيحة.',
            ]);
        }

        if (! $user->isActive()) {
            throw ValidationException::withMessages([
                'university_email' => match ($user->status) {
                    UserStatus::Pending   => 'حسابك قيد المراجعة من قِبَل الإدارة. يرجى الانتظار.',
                    UserStatus::Suspended => 'حسابك موقوف. يرجى التواصل مع الإدارة.',
                    UserStatus::Disabled  => 'حسابك معطل. يرجى التواصل مع الإدارة.',
                    default               => 'حسابك غير مفعل.',
                },
            ]);
        }

        // Update last login timestamp
        $user->update(['last_login_at' => now()]);

        // Revoke all previous tokens and issue a new one (single-session policy)
        $user->tokens()->delete();
        $token = $user->createToken($deviceName)->plainTextToken;

        return [
            'user'  => $user->load('role'),
            'token' => $token,
        ];
    }

    /**
     * Revoke the current user's token (logout).
     */
    public function logout(User $user): void
    {
        $user->currentAccessToken()->delete();
    }
}
