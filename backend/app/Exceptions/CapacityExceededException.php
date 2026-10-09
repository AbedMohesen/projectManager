<?php

namespace App\Exceptions;

use Exception;

class CapacityExceededException extends Exception
{
    protected $message = 'عذراً، اكتملت المقاعد المتاحة لدى هذا المشرف.';
}
