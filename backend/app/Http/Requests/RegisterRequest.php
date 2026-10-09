<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validates student self-registration payload.
 * Source: FR-03, FR-04أ — student provides their credentials and university ID,
 * which is checked against preapproved_student_ids.
 */
class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Registration is open to unauthenticated users
    }

    public function rules(): array
    {
        $rules = [
            'name'             => ['required', 'string', 'max:255'],
            'university_email' => ['required', 'email', 'max:255', 'unique:users,university_email'],
            'university_id'    => ['required', 'string', 'max:100'],
            'faculty_id'       => ['required', 'integer'],
            'department_id'    => ['nullable', 'integer'],
            'password'         => ['required', 'string', 'min:8', 'confirmed'],
        ];

        if (\Illuminate\Support\Facades\Schema::hasTable('faculties')) {
            $rules['faculty_id'][] = 'exists:faculties,id';
        }
        if (\Illuminate\Support\Facades\Schema::hasTable('departments')) {
            $rules['department_id'][] = 'exists:departments,id';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'name.required'             => 'الاسم الكامل مطلوب.',
            'university_email.required' => 'البريد الجامعي مطلوب.',
            'university_email.email'    => 'البريد الجامعي غير صالح.',
            'university_email.unique'   => 'هذا البريد مسجل مسبقاً.',
            'university_id.required'    => 'الرقم الجامعي مطلوب.',
            'faculty_id.required'       => 'يرجى اختيار الكلية.',
            'faculty_id.exists'         => 'الكلية المختارة غير موجودة.',
            'department_id.exists'      => 'القسم المختار غير موجود.',
            'password.required'         => 'كلمة المرور مطلوبة.',
            'password.min'              => 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.',
            'password.confirmed'        => 'تأكيد كلمة المرور غير متطابق.',
        ];
    }
}
