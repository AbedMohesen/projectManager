<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SupervisorProfileUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'bio'                        => ['nullable', 'string', 'max:2000'],
            'is_accepting_registrations' => ['nullable', 'boolean'],
            'capacity'                   => ['nullable', 'integer', 'min:1'],
            'tag_ids'                    => ['nullable', 'array'],
            'tag_ids.*'                  => ['integer', 'exists:tags,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'capacity.min' => 'يجب أن تكون السعة أكبر من صفر.',
        ];
    }
}
