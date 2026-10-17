<?php

use App\Http\Controllers\AcademicTermController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ConversationController;
use App\Http\Controllers\CoordinatorTeamController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\EvaluationController;
use App\Http\Controllers\ExportController;
use App\Http\Controllers\FacultyController;
use App\Http\Controllers\MeetingController;
use App\Http\Controllers\MeetingMinutesController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\RegistrationController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StageController;
use App\Http\Controllers\StageDeadlineExtensionController;
use App\Http\Controllers\StageTemplateController;
use App\Http\Controllers\SubmissionController;
use App\Http\Controllers\SubmissionRevisionRequestController;
use App\Http\Controllers\SubmissionVersionController;
use App\Http\Controllers\SupervisorController;
use App\Http\Controllers\TagController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TeamInvitationController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Graduation Projects Platform v1.3
|--------------------------------------------------------------------------
|
| Phase 1.0.2: Authentication endpoints.
| Phase 1.0.3: Academic Structure (Faculties, Departments, Academic Terms).
| Phase 1.0.4: Supervisors & Domain Tags.
|
*/

// ─── Public Routes (v1) ───────────────────────────────────────────────────────
Route::prefix('v1')->group(function () {
    // Auth
    Route::prefix('auth')->name('auth.')->group(function () {
        Route::post('/register', [AuthController::class, 'register'])->name('register');
        Route::post('/login', [AuthController::class, 'login'])->name('login');
    });

    // Academic Structure (Read-only for public/registration)
    Route::get('/faculties', [FacultyController::class, 'index'])->name('faculties.index');
    Route::get('/faculties/{faculty}', [FacultyController::class, 'show'])->name('faculties.show');

    Route::get('/departments', [DepartmentController::class, 'index'])->name('departments.index');
    Route::get('/departments/{department}', [DepartmentController::class, 'show'])->name('departments.show');

    Route::get('/academic-terms', [AcademicTermController::class, 'index'])->name('academic-terms.index');
    Route::get('/academic-terms/{academicTerm}', [AcademicTermController::class, 'show'])->name('academic-terms.show');

    // Supervisors & Tags (Read-only browsing for public/students)
    Route::get('/supervisors', [SupervisorController::class, 'index'])->name('supervisors.index');
    Route::get('/supervisors/{supervisor}', [SupervisorController::class, 'show'])->name('supervisors.show');
    Route::get('/supervisors/{supervisor}/tags', [SupervisorController::class, 'tags'])->name('supervisors.tags');
    Route::get('/tags', [TagController::class, 'index'])->name('tags.index');
});

// ─── Protected Routes (v1, auth:sanctum) ───────────────────────────────────────
Route::prefix('v1')->middleware('auth:sanctum')->group(function () {
    // Auth
    Route::prefix('auth')->name('auth.')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::get('/me', [AuthController::class, 'me'])->name('me');
    });

    // Faculties Management
    Route::post('/faculties', [FacultyController::class, 'store'])->name('faculties.store');
    Route::put('/faculties/{faculty}', [FacultyController::class, 'update'])->name('faculties.update');
    Route::delete('/faculties/{faculty}', [FacultyController::class, 'destroy'])->name('faculties.destroy');

    // Departments Management
    Route::post('/departments', [DepartmentController::class, 'store'])->name('departments.store');
    Route::put('/departments/{department}', [DepartmentController::class, 'update'])->name('departments.update');
    Route::delete('/departments/{department}', [DepartmentController::class, 'destroy'])->name('departments.destroy');

    // Academic Terms Management
    Route::post('/academic-terms', [AcademicTermController::class, 'store'])->name('academic-terms.store');
    Route::put('/academic-terms/{academicTerm}', [AcademicTermController::class, 'update'])->name('academic-terms.update');
    Route::delete('/academic-terms/{academicTerm}', [AcademicTermController::class, 'destroy'])->name('academic-terms.destroy');
    Route::post('/academic-terms/{academicTerm}/activate', [AcademicTermController::class, 'activate'])->name('academic-terms.activate');

    // Supervisors Management & Operations
    Route::post('/supervisors', [SupervisorController::class, 'store'])->name('supervisors.store');
    Route::put('/supervisors/{supervisor}', [SupervisorController::class, 'update'])->name('supervisors.update');
    Route::patch('/supervisors/{supervisor}', [SupervisorController::class, 'update'])->name('supervisors.patch');
    Route::post('/supervisors/{supervisor}/capacity', [SupervisorController::class, 'updateCapacity'])->name('supervisors.updateCapacity');
    Route::get('/supervisors/{supervisor}/capacity-history', [SupervisorController::class, 'capacityHistory'])->name('supervisors.capacityHistory');
    Route::post('/supervisors/{supervisor}/tags', [SupervisorController::class, 'addTag'])->name('supervisors.addTag');
    Route::delete('/supervisors/{supervisor}/tags/{tag}', [SupervisorController::class, 'removeTag'])->name('supervisors.removeTag');

    // Tags Management
    Route::post('/tags', [TagController::class, 'store'])->name('tags.store');

    // Phase 1.0.5: Supervisor Registrations & Waitlist
    Route::prefix('registrations')->name('registrations.')->group(function () {
        Route::post('/', [RegistrationController::class, 'register'])->name('register');
        Route::delete('/', [RegistrationController::class, 'cancel'])->name('cancel');
        Route::get('/my', [RegistrationController::class, 'myRegistration'])->name('my');
        Route::get('/alternatives', [RegistrationController::class, 'alternatives'])->name('alternatives');
    });

    Route::prefix('waitlists')->name('waitlists.')->group(function () {
        Route::post('/', [RegistrationController::class, 'joinWaitlist'])->name('join');
        Route::get('/my', [RegistrationController::class, 'myWaitlist'])->name('my');
    });

    // Phase 1.0.6: Teams & Team Formation
    Route::prefix('teams')->name('teams.')->group(function () {
        Route::get('/my', [TeamController::class, 'getMyTeam'])->name('my');
        Route::post('/', [TeamController::class, 'store'])->name('store');
        Route::get('/{id}', [TeamController::class, 'show'])->name('show');
        Route::get('/{id}/available-students', [TeamController::class, 'getAvailableStudents'])->name('availableStudents');
        Route::post('/{id}/invitations', [TeamInvitationController::class, 'invite'])->name('invite');
        Route::delete('/{id}/members/{studentId}', [TeamController::class, 'removeMember'])->name('removeMember');
        Route::post('/{id}/leave', [TeamController::class, 'leave'])->name('leave');
        Route::post('/{id}/request-incomplete-lock', [TeamController::class, 'requestIncompleteLock'])->name('requestIncompleteLock');
    });

    // Phase 1.0.6: Team Invitations
    Route::prefix('invitations')->name('invitations.')->group(function () {
        Route::get('/my', [TeamInvitationController::class, 'getMyInvitations'])->name('my');
        Route::post('/{id}/accept', [TeamInvitationController::class, 'accept'])->name('accept');
        Route::post('/{id}/reject', [TeamInvitationController::class, 'reject'])->name('reject');
        Route::delete('/{id}', [TeamInvitationController::class, 'cancel'])->name('cancel');
    });

    // Phase 1.0.7: Coordinator Team Management & Locking (FR-15, FR-16أ, FR-17, BR-11)
    Route::prefix('coordinator')->name('coordinator.')->group(function () {
        Route::get('/teams', [CoordinatorTeamController::class, 'index'])->name('teams.index');
        Route::post('/teams/{id}/unlock', [CoordinatorTeamController::class, 'unlock'])->name('teams.unlock');
        Route::post('/teams/bulk-lock', [CoordinatorTeamController::class, 'bulkLock'])->name('teams.bulkLock');
        Route::post('/teams/{id}/transfer', [CoordinatorTeamController::class, 'transfer'])->name('teams.transfer');
        Route::post('/teams/{id}/assign-student', [CoordinatorTeamController::class, 'assignStudent'])->name('teams.assignStudent');
        Route::get('/incomplete-locks', [CoordinatorTeamController::class, 'incompleteLocks'])->name('incompleteLocks.index');
        Route::post('/incomplete-locks/{id}/approve', [CoordinatorTeamController::class, 'approveIncompleteLock'])->name('incompleteLocks.approve');
        Route::post('/incomplete-locks/{id}/reject', [CoordinatorTeamController::class, 'rejectIncompleteLock'])->name('incompleteLocks.reject');
        Route::get('/unassigned-students', [CoordinatorTeamController::class, 'unassignedStudents'])->name('unassignedStudents.index');
    });

    // Phase 1.1.1: Stage Templates (FR-18, US-055)
    Route::prefix('stage-templates')->name('stageTemplates.')->group(function () {
        Route::get('/', [StageTemplateController::class, 'index'])->name('index');
        Route::post('/', [StageTemplateController::class, 'store'])->name('store');
        Route::get('/{id}', [StageTemplateController::class, 'show'])->name('show');
        Route::put('/{id}', [StageTemplateController::class, 'update'])->name('update');
        Route::delete('/{id}', [StageTemplateController::class, 'destroy'])->name('destroy');
        Route::post('/{id}/apply-to-team', [StageTemplateController::class, 'applyToTeam'])->name('applyToTeam');
    });

    // Phase 1.1.1: Operational Stages (FR-18, FR-18أ, FR-18ب, US-093)
    Route::get('/teams/{teamId}/stages', [StageController::class, 'index'])->name('teams.stages.index');
    Route::prefix('stages')->name('stages.')->group(function () {
        Route::get('/{id}', [StageController::class, 'show'])->name('show');
        Route::put('/{id}', [StageController::class, 'update'])->name('update');
        Route::post('/{id}/lock', [StageController::class, 'lock'])->name('lock');

        // Phase 1.1.1: Stage Deadline Extensions (FR-20أ, US-056)
        Route::post('/{id}/extensions', [StageDeadlineExtensionController::class, 'store'])->name('extensions.store');
        Route::get('/{id}/extensions', [StageDeadlineExtensionController::class, 'index'])->name('extensions.index');

        // Phase 1.1.2: Submissions (FR-19, FR-20, FR-21, FR-22)
        Route::post('/{id}/submissions', [SubmissionController::class, 'store'])->name('submissions.store');
        Route::get('/{id}/submissions', [SubmissionController::class, 'show'])->name('submissions.show');
        Route::post('/{id}/submissions/presigned-upload', [SubmissionController::class, 'presignedUpload'])->name('submissions.presignedUpload');
    });

    // Phase 1.1.2: Submission Versions & Downloads (FR-21ب, FR-23أ)
    Route::get('/submissions/{id}/versions', [SubmissionVersionController::class, 'index'])->name('submissions.versions.index');
    Route::get('/submission-versions/{id}/download', [SubmissionController::class, 'download'])->name('submissionVersions.download');

    // Phase 1.1.3: Submission Revision Requests (FR-23, FR-23أ, US-024)
    Route::post('/submissions/{id}/revisions', [SubmissionRevisionRequestController::class, 'store'])->name('submissions.revisions.store');
    Route::get('/submissions/{id}/revisions', [SubmissionRevisionRequestController::class, 'index'])->name('submissions.revisions.index');
    Route::post('/submission-revisions/{id}/cancel', [SubmissionRevisionRequestController::class, 'cancel'])->name('submissions.revisions.cancel');

    // Phase 1.1.4: Stage Evaluation & Grading (FR-24, FR-25, FR-25أ-د, FR-26)
    Route::post('/stages/{stageId}/evaluation', [EvaluationController::class, 'store'])->name('stages.evaluation.store');
    Route::get('/stages/{stageId}/evaluation', [EvaluationController::class, 'show'])->name('stages.evaluation.show');
    Route::post('/evaluations/{evaluationId}/approve', [EvaluationController::class, 'approve'])->name('evaluations.approve');
    Route::get('/teams/{teamId}/evaluations', [EvaluationController::class, 'indexByTeam'])->name('teams.evaluations.index');

    // Phase 1.1.5: In-Platform Notifications (FR-32, FR-32أ, FR-32ب, FR-32د)
    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::get('/', [NotificationController::class, 'index'])->name('index');
        Route::get('/unread-count', [NotificationController::class, 'unreadCount'])->name('unreadCount');
        Route::post('/mark-all-read', [NotificationController::class, 'markAllAsRead'])->name('markAllAsRead');
        Route::post('/{id}/read', [NotificationController::class, 'markAsRead'])->name('markAsRead');
        Route::delete('/{id}', [NotificationController::class, 'destroy'])->name('destroy');
    });

    // Phase 1.2.1: Conversations & Messaging (FR-27, FR-27a, FR-27b, US-029, US-030, US-086, US-100)
    Route::prefix('conversations')->name('conversations.')->group(function () {
        Route::get('/', [ConversationController::class, 'index'])->name('index');
        Route::post('/', [ConversationController::class, 'store'])->name('store');
        Route::get('/{id}', [ConversationController::class, 'show'])->name('show');
        Route::post('/{id}/archive', [ConversationController::class, 'archive'])->name('archive');
        Route::get('/{id}/messages', [MessageController::class, 'index'])->name('messages.index');
        Route::post('/{id}/messages', [MessageController::class, 'store'])->name('messages.store');
    });

    // Phase 1.2.2: Meetings Scheduling & Management (FR-28, FR-28a, FR-28b, FR-28c)
    Route::prefix('meetings')->name('meetings.')->group(function () {
        Route::get('/', [MeetingController::class, 'index'])->name('index');
        Route::post('/', [MeetingController::class, 'store'])->name('store');
        Route::get('/{meeting}', [MeetingController::class, 'show'])->name('show');
        Route::put('/{meeting}', [MeetingController::class, 'update'])->name('update');
        Route::post('/{meeting}/cancel', [MeetingController::class, 'cancel'])->name('cancel');
        Route::delete('/{meeting}', [MeetingController::class, 'destroy'])->name('destroy');
    });

    // Phase 1.2.3: Meeting Minutes Management (FR-29, FR-29a, FR-29b, FR-29c)
    Route::get('/meetings/{meeting}/minutes', [MeetingMinutesController::class, 'showByMeeting'])->name('meetings.minutes.show');
    Route::post('/meetings/{meeting}/minutes', [MeetingMinutesController::class, 'store'])->name('meetings.minutes.store');
    Route::get('/meeting-minutes/{minute}', [MeetingMinutesController::class, 'show'])->name('meetingMinutes.show');
    Route::put('/meeting-minutes/{minute}', [MeetingMinutesController::class, 'update'])->name('meetingMinutes.update');
    Route::post('/meeting-minutes/{minute}/supervisor-note', [MeetingMinutesController::class, 'addSupervisorNote'])->name('meetingMinutes.supervisorNote');

    // Phase 1.2.4: Analytical Reports & Coordinator KPIs (FR-30, FR-30a, FR-30c, ADR-018, US-037, US-038, US-083, US-103)
    Route::prefix('reports')->name('reports.')->group(function () {
        Route::get('/kpis', [ReportController::class, 'kpis'])->name('kpis');
        Route::get('/progress', [ReportController::class, 'progress'])->name('progress');
        Route::get('/distribution', [ReportController::class, 'distribution'])->name('distribution');
        Route::get('/performance', [ReportController::class, 'performance'])->name('performance');
        Route::get('/activity', [ReportController::class, 'activity'])->name('activity');
        Route::post('/refresh', [ReportController::class, 'refresh'])->name('refresh');
    });

    // Phase 1.2.5: Official Exports (FR-31a/b/c, ADR-018, Excel Multi-Sheet, Official University PDF)
    Route::prefix('exports')->name('exports.')->group(function () {
        Route::match(['get', 'post'], '/grades', [ExportController::class, 'grades'])->name('grades');
        Route::get('/grades/preview', [ExportController::class, 'gradesPreview'])->name('grades.preview');
        Route::match(['get', 'post'], '/final-lists', [ExportController::class, 'finalLists'])->name('finalLists');
        Route::get('/final-lists/preview', [ExportController::class, 'finalListsPreview'])->name('finalLists.preview');
        Route::match(['get', 'post'], '/audit', [ExportController::class, 'audit'])->name('audit');
    });
});
