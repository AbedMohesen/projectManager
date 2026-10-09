<?php

namespace App\Exceptions;

use Exception;

class AlreadyInTeamException extends Exception
{
    public function __construct(string $message = 'الطالب منضم بالفعل إلى فريق نشط، ولا يمكن الانضمام لأكثر من فريق.')
    {
        parent::__construct($message, 422);
    }
}
