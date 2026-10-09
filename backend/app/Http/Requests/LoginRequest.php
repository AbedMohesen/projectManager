<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validates login credentials.
 * Source: FR-01 — login with university email and password.
 */
class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'university_email' => ['required', 'email', 'max:255'],
            'password'         => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'university_email.required' => 'البريد الجامعي مطلوب.',
            'university_email.email'    => 'البريد الجامعي غير صالح.',
            'password.required'         => 'كلمة المرور مطلوبة.',
        ];
    }
}
