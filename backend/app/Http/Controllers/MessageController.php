<?php

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Http\Requests\SendMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Controller handling messages inside team conversations.
 * Source: API Contract /conversations/{id}/messages, FR-27, US-029, US-030.
 */
class MessageController extends Controller
{
    /**
     * List messages for a specific conversation channel (chronological order).
     * Enforces FR-27a: Coordinator and Admin are blocked via MessagePolicy/ConversationPolicy.
     */
    public function index(Request $request, $conversationId): AnonymousResourceCollection
    {
        $conversation = Conversation::with(['team.members', 'team.supervisor'])->findOrFail($conversationId);

        $this->authorize('view', $conversation);

        $perPage = (int) $request->input('per_page', 50);

        $messages = $conversation->messages()
            ->with(['sender.role'])
            ->orderBy('created_at', 'asc')
            ->paginate($perPage);

        return MessageResource::collection($messages);
    }

    /**
     * Post a new message to the conversation channel.
     * Enforces FR-27 (active team members/supervisor only) and FR-27b (rejects if archived).
     */
    public function store(SendMessageRequest $request, $conversationId): JsonResponse
    {
        $conversation = Conversation::with(['team.members', 'team.supervisor'])->findOrFail($conversationId);

        // Check if conversation is archived (FR-27b)
        if ($conversation->isArchived()) {
            abort(422, 'المحادثة مؤرشفة، لا يمكن إرسال رسائل جديدة.');
        }

        $this->authorize('create', [Message::class, $conversation]);

        $message = $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body' => $request->input('body'),
        ]);

        $message->load(['sender.role']);

        // Broadcast real-time event to channel listeners (FR-27, US-029)
        broadcast(new MessageSent($message))->toOthers();

        return (new MessageResource($message))
            ->response()
            ->setStatusCode(201);
    }
}
