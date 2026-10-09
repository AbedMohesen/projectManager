<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SupervisorProfileCreateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'user_id'                    => ['required', 'integer', 'exists:users,id', 'unique:supervisor_profiles,user_id'],
            'capacity'                   => ['required', 'integer', 'min:1'],
            'bio'                        => ['nullable', 'string', 'max:2000'],
            'is_accepting_registrations' => ['boolean'],
            'tag_ids'                    => ['nullable', 'array'],
            'tag_ids.*'                  => ['integer', 'exists:tags,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.required'  => 'معرف المستخدم مطلوب.',
            'user_id.unique'    => 'تم إنشاء ملف مشرف لهذا المستخدم مسبقاً.',
            'capacity.required' => 'سعة المشرف مطلوبة.',
            'capacity.min'      => 'يجب أن تكون السعة أكبر من صفر.',
        ];
    }
}
