<?php

namespace App\Http\Requests;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class MeetingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'starts_at' => ['sometimes', 'required', 'date'],
            'ends_at' => ['sometimes', 'required', 'date'],
            'meeting_url' => ['nullable', 'string', 'url', 'max:2048'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $meeting = $this->route('meeting');
                $startsAt = $this->has('starts_at')
                    ? Carbon::parse($this->input('starts_at'))
                    : ($meeting ? Carbon::parse($meeting->starts_at) : null);
                $endsAt = $this->has('ends_at')
                    ? Carbon::parse($this->input('ends_at'))
                    : ($meeting ? Carbon::parse($meeting->ends_at) : null);

                if ($startsAt && $endsAt && $endsAt->lte($startsAt)) {
                    $validator->errors()->add('ends_at', 'يجب أن يكون وقت انتهاء الاجتماع بعد وقت البدء.');
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'عنوان الاجتماع مطلوب.',
            'title.max' => 'يجب ألا يتجاوز عنوان الاجتماع 255 حرفاً.',
            'starts_at.required' => 'وقت بدء الاجتماع مطلوب.',
            'starts_at.date' => 'صيغة وقت بدء الاجتماع غير صالحة.',
            'ends_at.required' => 'وقت انتهاء الاجتماع مطلوب.',
            'ends_at.date' => 'صيغة وقت انتهاء الاجتماع غير صالحة.',
            'meeting_url.url' => 'رابط الاجتماع يجب أن يكون رابطاً صالحاً.',
            'meeting_url.max' => 'رابط الاجتماع طويل جداً.',
        ];
    }
}
