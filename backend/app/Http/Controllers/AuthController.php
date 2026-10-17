<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * @tags Authentication
 */
class AuthController extends Controller
{
    public function __construct(
        private readonly AuthService $authService
    ) {}

    /**
     * Register a new student account.
     *
     * @operationId auth.register
     *
     * @response 201 UserResource with token
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = $this->authService->register($request);

        return response()->json([
            'message' => 'تم إنشاء حسابك بنجاح. يرجى انتظار تفعيل الحساب من قِبَل الإدارة.',
            'data' => new UserResource($user),
        ], 201);
    }

    /**
     * Login with university email and password.
     *
     * @operationId auth.login
     *
     * @response 200 {user, token}
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->authService->login(
            universityEmail: $request->validated('university_email'),
            password: $request->validated('password'),
            deviceName: $request->userAgent() ?? 'web',
        );

        return response()->json([
            'message' => 'تم تسجيل الدخول بنجاح.',
            'data' => [
                'user' => new UserResource($result['user']),
                'token' => $result['token'],
            ],
        ]);
    }

    /**
     * Logout the authenticated user (revoke current token).
     *
     * @operationId auth.logout
     */
    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return response()->json([
            'message' => 'تم تسجيل الخروج بنجاح.',
        ]);
    }

    /**
     * Return the currently authenticated user's profile.
     *
     * @operationId auth.me
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data' => new UserResource($request->user()->load('role')),
        ]);
    }
}
