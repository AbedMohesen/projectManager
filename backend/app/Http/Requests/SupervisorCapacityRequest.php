<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SupervisorCapacityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'capacity' => ['required', 'integer', 'min:1'],
        ];
    }

    public function messages(): array
    {
        return [
            'capacity.required' => 'قيمة السعة مطلوبة.',
            'capacity.min'      => 'يجب أن تكون السعة أكبر من صفر.',
        ];
    }
}
