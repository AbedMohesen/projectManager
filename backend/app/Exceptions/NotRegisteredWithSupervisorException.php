<?php

namespace App\Exceptions;

use Exception;

class NotRegisteredWithSupervisorException extends Exception
{
    public function __construct(string $message = 'يجب أن تكون مسجلاً لدى مشرف أكاديمي معتمد قبل البدء بتشكيل فريق.')
    {
        parent::__construct($message, 422);
    }
}
