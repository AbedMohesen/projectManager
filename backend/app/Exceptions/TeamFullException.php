<?php

namespace App\Exceptions;

use Exception;

class TeamFullException extends Exception
{
    public function __construct(string $message = 'الفريق مكتمل النصاب ولا يقبل أعضاء جدد.')
    {
        parent::__construct($message, 422);
    }
}
