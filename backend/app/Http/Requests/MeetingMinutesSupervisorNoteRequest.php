<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MeetingMinutesSupervisorNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'supervisor_note' => ['required', 'string', 'min:1', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'supervisor_note.required' => 'ملاحظة المشرف مطلوبة.',
            'supervisor_note.min' => 'يجب ألا تكون الملاحظة فارغة.',
            'supervisor_note.max' => 'يجب ألا تتجاوز ملاحظة المشرف 5000 حرف.',
        ];
    }
}
