<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MeetingCreateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'team_id' => ['required', 'integer', 'exists:teams,id'],
            'title' => ['required', 'string', 'max:255'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'meeting_url' => ['nullable', 'string', 'url', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'team_id.required' => 'معرف الفريق مطلوب.',
            'team_id.exists' => 'الفريق المحدد غير موجود.',
            'title.required' => 'عنوان الاجتماع مطلوب.',
            'title.max' => 'يجب ألا يتجاوز عنوان الاجتماع 255 حرفاً.',
            'starts_at.required' => 'وقت بدء الاجتماع مطلوب.',
            'starts_at.date' => 'صيغة وقت بدء الاجتماع غير صالحة.',
            'ends_at.required' => 'وقت انتهاء الاجتماع مطلوب.',
            'ends_at.date' => 'صيغة وقت انتهاء الاجتماع غير صالحة.',
            'ends_at.after' => 'يجب أن يكون وقت انتهاء الاجتماع بعد وقت البدء.',
            'meeting_url.url' => 'رابط الاجتماع يجب أن يكون رابطاً صالحاً.',
            'meeting_url.max' => 'رابط الاجتماع طويل جداً.',
        ];
    }
}
