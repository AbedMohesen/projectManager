<?php

namespace App\Exceptions;

use Exception;

class AlreadyRegisteredException extends Exception
{
    protected $message = 'الطالب مسجل بالفعل لدى مشرف في هذا الفصل الدراسي.';
}
