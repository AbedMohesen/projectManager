<?php

namespace App\Http\Controllers;

use App\Exceptions\AlreadyRegisteredException;
use App\Exceptions\CapacityExceededException;
use App\Exceptions\RegistrationPeriodClosedException;
use App\Exceptions\SupervisorNotAcceptingException;
use App\Http\Requests\RegisterSupervisorRequest;
use App\Http\Resources\SupervisorProfileResource;
use App\Http\Resources\SupervisorRegistrationResource;
use App\Http\Resources\WaitlistResource;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Services\RegistrationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RegistrationController extends Controller
{
    /**
     * Register the authenticated student with a supervisor.
     */
    public function register(RegisterSupervisorRequest $request, RegistrationService $service): JsonResponse
    {
        $this->authorize('create', SupervisorRegistration::class);

        $supervisor = SupervisorProfile::query()->findOrFail($request->validated('supervisor_id'));

        try {
            $registration = $service->registerStudent($request->user(), $supervisor);
            $registration->load(['supervisor.user.department', 'supervisor.user.faculty', 'academicTerm']);

            return response()->json([
                'message' => 'تم التسجيل لدى المشرف بنجاح.',
                'data'    => new SupervisorRegistrationResource($registration),
            ], 201);
        } catch (CapacityExceededException $e) {
            $alternatives = $service->getAlternatives($supervisor);

            return response()->json([
                'message'      => $e->getMessage(),
                'code'         => 'CAPACITY_FULL',
                'alternatives' => SupervisorProfileResource::collection($alternatives),
            ], 422);
        } catch (AlreadyRegisteredException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code'    => 'ALREADY_REGISTERED',
            ], 409);
        } catch (RegistrationPeriodClosedException|SupervisorNotAcceptingException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code'    => 'REGISTRATION_CLOSED',
            ], 422);
        }
    }

    /**
     * Cancel the authenticated student's active registration.
     */
    public function cancel(Request $request, RegistrationService $service): JsonResponse
    {
        $active = $service->getActiveRegistration($request->user());

        if (! $active) {
            return response()->json([
                'message' => 'لا يوجد تسجيل نشط لإلغائه.',
            ], 404);
        }

        $this->authorize('delete', $active);

        $cancelled = $service->cancelRegistration($request->user());

        return response()->json([
            'message' => 'تم إلغاء التسجيل بنجاح.',
            'data'    => new SupervisorRegistrationResource($cancelled),
        ]);
    }

    /**
     * Get the student's current active registration.
     */
    public function myRegistration(Request $request, RegistrationService $service): JsonResponse
    {
        $registration = $service->getActiveRegistration($request->user());

        return response()->json([
            'data' => $registration ? new SupervisorRegistrationResource($registration) : null,
        ]);
    }

    /**
     * Get alternative supervisors when a supervisor's capacity is full.
     */
    public function alternatives(Request $request, RegistrationService $service): JsonResponse
    {
        $request->validate([
            'supervisor_id' => ['required', 'integer', 'exists:supervisor_profiles,id'],
        ]);

        $supervisor = SupervisorProfile::query()->findOrFail($request->input('supervisor_id'));
        $alternatives = $service->getAlternatives($supervisor);

        return response()->json([
            'data' => SupervisorProfileResource::collection($alternatives),
        ]);
    }

    /**
     * Join supervisor's waitlist when capacity is full.
     */
    public function joinWaitlist(Request $request, RegistrationService $service): JsonResponse
    {
        $request->validate([
            'supervisor_id' => ['required', 'integer', 'exists:supervisor_profiles,id'],
            'reason'        => ['nullable', 'string', 'max:100'],
        ]);

        $supervisor = SupervisorProfile::query()->findOrFail($request->input('supervisor_id'));
        $waitlist = $service->addToWaitlist(
            $request->user(),
            $supervisor,
            $request->input('reason', 'اكتملت سعة المشرف')
        );

        $waitlist->load(['supervisor.user', 'academicTerm']);

        return response()->json([
            'message' => 'تمت إضافتك إلى قائمة الانتظار لدى المشرف.',
            'data'    => new WaitlistResource($waitlist),
        ], 201);
    }

    /**
     * Get the student's active waitlist entry.
     */
    public function myWaitlist(Request $request, RegistrationService $service): JsonResponse
    {
        $waitlist = $service->getActiveWaitlist($request->user());

        return response()->json([
            'data' => $waitlist ? new WaitlistResource($waitlist) : null,
        ]);
    }
}
