<?php

namespace App\Http\Controllers;

use App\Http\Requests\TagCreateRequest;
use App\Http\Resources\TagResource;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * @tags Tags
 */
class TagController extends Controller
{
    /**
     * List all available tags.
     *
     * @operationId tags.index
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Tag::query()->withCount('supervisorProfiles');

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->input('search') . '%');
        }

        $tags = $query->orderBy('name')->get();

        return TagResource::collection($tags);
    }

    /**
     * Create a new domain tag.
     *
     * @operationId tags.store
     */
    public function store(TagCreateRequest $request): JsonResponse
    {
        $this->authorize('create', Tag::class);

        $tag = Tag::firstOrCreate(['name' => trim($request->validated('name'))]);

        return response()->json([
            'data'    => new TagResource($tag),
            'message' => 'تم حفظ الوسم بنجاح.',
        ], 201);
    }
}
