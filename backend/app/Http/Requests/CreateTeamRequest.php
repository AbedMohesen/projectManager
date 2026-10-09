<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateTeamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && $this->user()->role?->name === 'student';
    }

    public function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.max' => 'يجب ألا يتجاوز اسم الفريق 100 حرف.',
        ];
    }
}
