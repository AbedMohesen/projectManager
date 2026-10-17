<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MeetingMinutesUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'content' => ['required', 'string', 'min:3'],
        ];
    }

    public function messages(): array
    {
        return [
            'content.required' => 'نص محضر الاجتماع مطلوب.',
            'content.min' => 'يجب أن يحتوي المحضر على 3 أحرف على الأقل.',
        ];
    }
}
