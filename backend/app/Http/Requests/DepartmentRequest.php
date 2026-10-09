<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $departmentId = $this->route('department')?->id ?? $this->route('department');
        $facultyId    = $this->input('faculty_id') ?? $this->route('department')?->faculty_id;

        return [
            'faculty_id' => ['required', 'integer', 'exists:faculties,id'],
            'name'       => ['required', 'string', 'max:255'],
            'code'       => [
                'required',
                'string',
                'max:50',
                Rule::unique('departments', 'code')
                    ->where('faculty_id', $facultyId)
                    ->ignore($departmentId),
            ],
            'is_active'  => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'faculty_id.required' => 'يرجى اختيار الكلية التابع لها القسم.',
            'faculty_id.exists'   => 'الكلية المحددة غير موجودة.',
            'name.required'       => 'اسم القسم مطلوب.',
            'code.required'       => 'رمز القسم مطلوب.',
            'code.unique'         => 'رمز القسم مستخدم مسبقاً داخل هذه الكلية.',
        ];
    }
}
