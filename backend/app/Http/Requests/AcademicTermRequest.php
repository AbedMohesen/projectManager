<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AcademicTermRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'                       => ['required', 'string', 'max:255'],
            'starts_at'                  => ['required', 'date'],
            'ends_at'                    => ['required', 'date', 'after:starts_at'],
            'is_active'                  => ['boolean'],
            'team_size'                  => ['nullable', 'integer', 'min:1'],
            'registration_opens_at'      => ['nullable', 'date'],
            'registration_closes_at'     => ['nullable', 'date', 'after:registration_opens_at'],
            'team_formation_opens_at'    => ['nullable', 'date'],
            'team_formation_closes_at'   => ['nullable', 'date', 'after:team_formation_opens_at'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'                      => 'اسم الفصل الدراسي مطلوب.',
            'starts_at.required'                 => 'تاريخ بداية الفصل مطلوب.',
            'ends_at.required'                   => 'تاريخ نهاية الفصل مطلوب.',
            'ends_at.after'                      => 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.',
            'team_size.min'                      => 'حجم الفريق يجب أن يكون عضواً واحداً على الأقل.',
            'registration_closes_at.after'       => 'تاريخ إغلاق التسجيل يجب أن يكون بعد تاريخ الفتح.',
            'team_formation_closes_at.after'     => 'تاريخ إغلاق تشكيل الفرق يجب أن يكون بعد تاريخ الفتح.',
        ];
    }
}
