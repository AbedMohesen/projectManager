<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ConversationCreateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'team_id' => ['required', 'integer', 'exists:teams,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'team_id.required' => 'معرف الفريق مطلوب.',
            'team_id.integer' => 'معرف الفريق غير صالح.',
            'team_id.exists' => 'الفريق المحدد غير موجود.',
        ];
    }
}
