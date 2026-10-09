<?php

namespace App\Exceptions;

use Exception;

class RegistrationPeriodClosedException extends Exception
{
    protected $message = 'فترة تسجيل المشرفين مغلقة حالياً أو لا يوجد فصل دراسي نشط.';
}
