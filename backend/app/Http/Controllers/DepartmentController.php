<?php

namespace App\Http\Controllers;

use App\Http\Requests\DepartmentRequest;
use App\Http\Resources\DepartmentResource;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * @tags Departments
 */
class DepartmentController extends Controller
{
    /**
     * List departments, optionally filtered by faculty_id.
     *
     * @operationId departments.index
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Department::query()->with('faculty');

        if ($request->filled('faculty_id')) {
            $query->where('faculty_id', $request->integer('faculty_id'));
        }

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        $departments = $query->orderBy('name')->get();

        return DepartmentResource::collection($departments);
    }

    /**
     * Create a new department (Admin only).
     *
     * @operationId departments.store
     */
    public function store(DepartmentRequest $request): JsonResponse
    {
        $this->authorize('create', Department::class);

        $department = Department::create($request->validated());
        $department->load('faculty');

        return response()->json([
            'message' => 'تم إنشاء القسم بنجاح.',
            'data'    => new DepartmentResource($department),
        ], 201);
    }

    /**
     * Show department details.
     *
     * @operationId departments.show
     */
    public function show(Department $department): JsonResponse
    {
        $department->load('faculty');

        return response()->json([
            'data' => new DepartmentResource($department),
        ]);
    }

    /**
     * Update department details (Admin only).
     *
     * @operationId departments.update
     */
    public function update(DepartmentRequest $request, Department $department): JsonResponse
    {
        $this->authorize('update', $department);

        $department->update($request->validated());
        $department->load('faculty');

        return response()->json([
            'message' => 'تم تعديل بيانات القسم بنجاح.',
            'data'    => new DepartmentResource($department),
        ]);
    }

    /**
     * Delete/deactivate a department (Admin only).
     *
     * @operationId departments.destroy
     */
    public function destroy(Department $department): JsonResponse
    {
        $this->authorize('delete', $department);

        if ($department->users()->exists()) {
            $department->update(['is_active' => false]);

            return response()->json([
                'message' => 'تم تعطيل القسم بنجاح نظراً لوجود مستخدمين مرتبطين به.',
            ]);
        }

        $department->delete();

        return response()->json([
            'message' => 'تم حذف القسم بنجاح.',
        ]);
    }
}
