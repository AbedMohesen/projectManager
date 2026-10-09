<?php

namespace App\Http\Controllers;

use App\Http\Requests\FacultyRequest;
use App\Http\Resources\FacultyResource;
use App\Models\Faculty;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * @tags Faculties
 */
class FacultyController extends Controller
{
    /**
     * List all faculties.
     *
     * @operationId faculties.index
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Faculty::query()->withCount('departments');

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        $faculties = $query->orderBy('name')->get();

        return FacultyResource::collection($faculties);
    }

    /**
     * Create a new faculty (Admin only).
     *
     * @operationId faculties.store
     */
    public function store(FacultyRequest $request): JsonResponse
    {
        $this->authorize('create', Faculty::class);

        $faculty = Faculty::create($request->validated());

        return response()->json([
            'message' => 'تم إنشاء الكلية بنجاح.',
            'data'    => new FacultyResource($faculty),
        ], 201);
    }

    /**
     * Get a single faculty with its departments.
     *
     * @operationId faculties.show
     */
    public function show(Faculty $faculty): JsonResponse
    {
        $faculty->load('departments');

        return response()->json([
            'data' => new FacultyResource($faculty),
        ]);
    }

    /**
     * Update an existing faculty (Admin only).
     *
     * @operationId faculties.update
     */
    public function update(FacultyRequest $request, Faculty $faculty): JsonResponse
    {
        $this->authorize('update', $faculty);

        $faculty->update($request->validated());

        return response()->json([
            'message' => 'تم تعديل بيانات الكلية بنجاح.',
            'data'    => new FacultyResource($faculty),
        ]);
    }

    /**
     * Delete/deactivate a faculty (Admin only).
     *
     * @operationId faculties.destroy
     */
    public function destroy(Faculty $faculty): JsonResponse
    {
        $this->authorize('delete', $faculty);

        // Check if faculty has departments or users before deleting
        if ($faculty->departments()->exists() || $faculty->users()->exists()) {
            // Soft deactivate if rows are linked
            $faculty->update(['is_active' => false]);

            return response()->json([
                'message' => 'تم تعطيل الكلية بنجاح نظراً لوجود أقسام أو مستخدمين مرتبطين بها.',
            ]);
        }

        $faculty->delete();

        return response()->json([
            'message' => 'تم حذف الكلية بنجاح.',
        ]);
    }
}
