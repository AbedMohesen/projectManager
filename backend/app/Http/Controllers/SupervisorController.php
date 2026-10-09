<?php

namespace App\Http\Controllers;

use App\Http\Requests\SupervisorCapacityRequest;
use App\Http\Requests\SupervisorProfileCreateRequest;
use App\Http\Requests\SupervisorProfileUpdateRequest;
use App\Http\Resources\SupervisorCapacityHistoryResource;
use App\Http\Resources\SupervisorProfileResource;
use App\Http\Resources\TagResource;
use App\Models\SupervisorProfile;
use App\Models\Tag;
use App\Services\SupervisorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * @tags Supervisors
 */
class SupervisorController extends Controller
{
    /**
     * List supervisor profiles with search and filtering.
     *
     * @operationId supervisors.index
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = SupervisorProfile::query()
            ->with(['user.department', 'user.faculty', 'tags']);

        if ($request->filled('search')) {
            $query->search($request->input('search'));
        }

        if ($request->filled('department_id')) {
            $query->inDepartment($request->input('department_id'));
        }

        if ($request->filled('faculty_id')) {
            $query->whereHas('user', function ($q) use ($request) {
                $q->where('faculty_id', $request->input('faculty_id'));
            });
        }

        if ($request->filled('tag_id')) {
            $query->withTag($request->input('tag_id'));
        }

        if ($request->has('is_accepting_registrations')) {
            $query->where('is_accepting_registrations', $request->boolean('is_accepting_registrations'));
        }

        $perPage = min((int) $request->input('per_page', 15), 100);
        $profiles = $query->paginate($perPage);

        return SupervisorProfileResource::collection($profiles);
    }

    /**
     * Get a single supervisor profile.
     *
     * @operationId supervisors.show
     */
    public function show(SupervisorProfile $supervisor): JsonResponse
    {
        $supervisor->load(['user.department', 'user.faculty', 'tags']);

        return response()->json([
            'data'    => new SupervisorProfileResource($supervisor),
            'message' => 'تم استرجاع بيانات المشرف بنجاح.',
        ]);
    }

    /**
     * Create a new supervisor profile.
     *
     * @operationId supervisors.store
     */
    public function store(SupervisorProfileCreateRequest $request, SupervisorService $service): JsonResponse
    {
        $this->authorize('create', SupervisorProfile::class);

        $profile = $service->createProfile($request->validated(), $request->user());

        return response()->json([
            'data'    => new SupervisorProfileResource($profile),
            'message' => 'تم إنشاء ملف المشرف بنجاح.',
        ], 201);
    }

    /**
     * Update an existing supervisor profile.
     *
     * @operationId supervisors.update
     */
    public function update(
        SupervisorProfileUpdateRequest $request,
        SupervisorProfile $supervisor,
        SupervisorService $service
    ): JsonResponse {
        $this->authorize('update', $supervisor);

        $data = $request->validated();

        if (isset($data['capacity']) && $data['capacity'] !== $supervisor->capacity) {
            $this->authorize('setCapacity', $supervisor);
        }

        $profile = $service->updateProfile($supervisor, $data, $request->user());

        return response()->json([
            'data'    => new SupervisorProfileResource($profile),
            'message' => 'تم تحديث ملف المشرف بنجاح.',
        ]);
    }

    /**
     * Set supervisor student capacity.
     *
     * @operationId supervisors.setCapacity
     */
    public function updateCapacity(
        SupervisorCapacityRequest $request,
        SupervisorProfile $supervisor,
        SupervisorService $service
    ): JsonResponse {
        $this->authorize('setCapacity', $supervisor);

        $profile = $service->updateCapacity($supervisor, (int) $request->validated('capacity'), $request->user());

        return response()->json([
            'data'    => new SupervisorProfileResource($profile),
            'message' => 'تم تحديث سعة المشرف بنجاح وتسجيل العملية في السجل.',
        ]);
    }

    /**
     * List capacity audit history for this supervisor.
     *
     * @operationId supervisors.capacityHistory
     */
    public function capacityHistory(SupervisorProfile $supervisor): AnonymousResourceCollection
    {
        $this->authorize('viewCapacityHistory', $supervisor);

        $histories = $supervisor->capacityHistories()->with('changedBy')->get();

        return SupervisorCapacityHistoryResource::collection($histories);
    }

    /**
     * Get tags assigned to this supervisor.
     *
     * @operationId supervisors.tags
     */
    public function tags(SupervisorProfile $supervisor): AnonymousResourceCollection
    {
        return TagResource::collection($supervisor->tags);
    }

    /**
     * Add a domain tag to this supervisor.
     *
     * @operationId supervisors.addTag
     */
    public function addTag(
        Request $request,
        SupervisorProfile $supervisor,
        SupervisorService $service
    ): JsonResponse {
        $this->authorize('manageTags', $supervisor);

        $validated = $request->validate([
            'name'   => ['nullable', 'string', 'max:100'],
            'tag_id' => ['nullable', 'integer', 'exists:tags,id'],
        ]);

        $tagInput = $validated['tag_id'] ?? $validated['name'] ?? null;
        if (! $tagInput) {
            return response()->json(['message' => 'يجب إرسال اسم الوسم أو معرفه.'], 422);
        }

        $tag = $service->addTag($supervisor, $tagInput);

        return response()->json([
            'data'    => new TagResource($tag),
            'message' => 'تم ربط الوسم بملف المشرف بنجاح.',
        ], 201);
    }

    /**
     * Remove a domain tag from this supervisor.
     *
     * @operationId supervisors.removeTag
     */
    public function removeTag(
        SupervisorProfile $supervisor,
        Tag $tag,
        SupervisorService $service
    ): JsonResponse {
        $this->authorize('manageTags', $supervisor);

        $service->removeTag($supervisor, $tag);

        return response()->json([
            'message' => 'تم فك ارتباط الوسم بملف المشرف بنجاح.',
        ]);
    }
}
