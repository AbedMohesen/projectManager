<?php

namespace App\Exceptions;

use Exception;

class SupervisorNotAcceptingException extends Exception
{
    protected $message = 'المشرف لا يستقبل طلبات تسجيل جديدة حالياً.';
}
