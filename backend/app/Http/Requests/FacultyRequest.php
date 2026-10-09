<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FacultyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $facultyId = $this->route('faculty')?->id ?? $this->route('faculty');

        return [
            'name'      => ['required', 'string', 'max:255'],
            'code'      => ['required', 'string', 'max:50', Rule::unique('faculties', 'code')->ignore($facultyId)],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'اسم الكلية مطلوب.',
            'code.required' => 'رمز الكلية مطلوب.',
            'code.unique'   => 'رمز الكلية مستخدم مسبقاً.',
        ];
    }
}
