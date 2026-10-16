<?php

namespace App\Http\Controllers;

use App\Enums\UserRoleScope;
use App\Models\Submission;
use App\Models\SubmissionVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubmissionVersionController extends Controller
{
    /**
     * List all versions of a submission (FR-23أ).
     */
    public function index(Request $request, int $submissionId): JsonResponse
    {
        $submission = Submission::with('stage.team.supervisor')->findOrFail($submissionId);
        $team = $submission->stage->team;
        $user = $request->user();

        // FR-23أ: Viewing versions is allowed for Team members, Supervisor, Coordinator, and Admin
        $isMember = $team->members()->where('student_id', $user->id)->exists() || $team->leader_id === $user->id;
        $isSupervisor = $team->supervisor && $team->supervisor->user_id === $user->id;
        $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

        if (! $isMember && ! $isSupervisor && ! $isCoordOrAdmin) {
            return response()->json(['message' => 'غير مصرح لك باستعراض نسخ هذا التسليم.'], 403);
        }

        $query = SubmissionVersion::with('createdBy')
            ->where('submission_id', $submissionId)
            ->orderBy('version_number');

        // Coordinators and Admins can optionally view soft-deleted versions to track audit history
        if ($isCoordOrAdmin && $request->boolean('with_trashed')) {
            $query->withTrashed();
        }

        $versions = $query->get();

        return response()->json([
            'data' => $versions,
        ]);
    }
}
