<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterSupervisorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'supervisor_id' => ['required', 'integer', 'exists:supervisor_profiles,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'supervisor_id.required' => 'يرجى تحديد المشرف الأكاديمي المراد التسجيل لديه.',
            'supervisor_id.exists'   => 'المشرف المحدد غير موجود في النظام.',
        ];
    }
}
