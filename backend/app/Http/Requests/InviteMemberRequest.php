<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class InviteMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && $this->user()->role?->name === 'student';
    }

    public function rules(): array
    {
        return [
            'invited_student_id' => ['required', 'integer', 'exists:users,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'invited_student_id.required' => 'يجب تحديد الطالب المراد دعوته.',
            'invited_student_id.exists'   => 'الطالب المحدد غير مسجل في النظام.',
        ];
    }
}
