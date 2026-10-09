<?php

namespace App\Http\Controllers;

use App\Http\Requests\AcademicTermRequest;
use App\Http\Resources\AcademicTermResource;
use App\Models\AcademicTerm;
use App\Models\AcademicTermSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * @tags AcademicTerms
 */
class AcademicTermController extends Controller
{
    /**
     * List all academic terms with their settings.
     *
     * @operationId academicTerms.index
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = AcademicTerm::query()->with('settings');

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        $terms = $query->orderByDesc('starts_at')->get();

        return AcademicTermResource::collection($terms);
    }

    /**
     * Create a new academic term with settings (Admin only).
     *
     * @operationId academicTerms.store
     */
    public function store(AcademicTermRequest $request): JsonResponse
    {
        $this->authorize('create', AcademicTerm::class);

        $term = DB::transaction(function () use ($request) {
            $validated = $request->validated();

            // If new term is set to active, deactivate all other terms
            if (! empty($validated['is_active'])) {
                AcademicTerm::where('is_active', true)->update(['is_active' => false]);
            }

            $term = AcademicTerm::create([
                'name'      => $validated['name'],
                'starts_at' => $validated['starts_at'],
                'ends_at'   => $validated['ends_at'],
                'is_active' => $validated['is_active'] ?? false,
            ]);

            AcademicTermSetting::create([
                'academic_term_id'         => $term->id,
                'team_size'                => $validated['team_size'] ?? 5,
                'registration_opens_at'    => $validated['registration_opens_at'] ?? null,
                'registration_closes_at'   => $validated['registration_closes_at'] ?? null,
                'team_formation_opens_at'  => $validated['team_formation_opens_at'] ?? null,
                'team_formation_closes_at' => $validated['team_formation_closes_at'] ?? null,
            ]);

            return $term->load('settings');
        });

        return response()->json([
            'message' => 'تم إنشاء الفصل الدراسي وإعداداته بنجاح.',
            'data'    => new AcademicTermResource($term),
        ], 201);
    }

    /**
     * Show an academic term with its settings.
     *
     * @operationId academicTerms.show
     */
    public function show(AcademicTerm $academicTerm): JsonResponse
    {
        $academicTerm->load('settings');

        return response()->json([
            'data' => new AcademicTermResource($academicTerm),
        ]);
    }

    /**
     * Update an academic term and its settings (Admin only).
     *
     * @operationId academicTerms.update
     */
    public function update(AcademicTermRequest $request, AcademicTerm $academicTerm): JsonResponse
    {
        $this->authorize('update', $academicTerm);

        $term = DB::transaction(function () use ($request, $academicTerm) {
            $validated = $request->validated();

            if (! empty($validated['is_active'])) {
                AcademicTerm::where('id', '!=', $academicTerm->id)
                    ->where('is_active', true)
                    ->update(['is_active' => false]);
            }

            $academicTerm->update([
                'name'      => $validated['name'],
                'starts_at' => $validated['starts_at'],
                'ends_at'   => $validated['ends_at'],
                'is_active' => $validated['is_active'] ?? $academicTerm->is_active,
            ]);

            $academicTerm->settings()->updateOrCreate(
                ['academic_term_id' => $academicTerm->id],
                [
                    'team_size'                => $validated['team_size'] ?? 5,
                    'registration_opens_at'    => $validated['registration_opens_at'] ?? null,
                    'registration_closes_at'   => $validated['registration_closes_at'] ?? null,
                    'team_formation_opens_at'  => $validated['team_formation_opens_at'] ?? null,
                    'team_formation_closes_at' => $validated['team_formation_closes_at'] ?? null,
                ]
            );

            return $academicTerm->load('settings');
        });

        return response()->json([
            'message' => 'تم تحديث الفصل الدراسي وإعداداته بنجاح.',
            'data'    => new AcademicTermResource($term),
        ]);
    }

    /**
     * Delete an academic term (Admin only).
     *
     * @operationId academicTerms.destroy
     */
    public function destroy(AcademicTerm $academicTerm): JsonResponse
    {
        $this->authorize('delete', $academicTerm);

        if ($academicTerm->preapprovedStudentIds()->exists()) {
            return response()->json([
                'message' => 'لا يمكن حذف هذا الفصل الدراسي لوجود بيانات طلاب مسجلة به.',
            ], 422);
        }

        $academicTerm->delete();

        return response()->json([
            'message' => 'تم حذف الفصل الدراسي بنجاح.',
        ]);
    }

    /**
     * Set a term as the active term (Admin only).
     *
     * @operationId academicTerms.activate
     */
    public function activate(AcademicTerm $academicTerm): JsonResponse
    {
        $this->authorize('update', $academicTerm);

        DB::transaction(function () use ($academicTerm) {
            AcademicTerm::where('is_active', true)->update(['is_active' => false]);
            $academicTerm->update(['is_active' => true]);
        });

        return response()->json([
            'message' => 'تم تفعيل الفصل الدراسي بنجاح.',
            'data'    => new AcademicTermResource($academicTerm->load('settings')),
        ]);
    }
}
