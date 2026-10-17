<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SendMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'min:1', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'body.required' => 'نص الرسالة مطلوب.',
            'body.string' => 'نص الرسالة يجب أن يكون نصاً صالحاً.',
            'body.min' => 'لا يمكن إرسال رسالة فارغة.',
            'body.max' => 'يجب ألا يتجاوز نص الرسالة 5000 حرف.',
        ];
    }
}
