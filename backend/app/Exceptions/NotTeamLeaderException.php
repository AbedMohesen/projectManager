<?php

namespace App\Exceptions;

use Exception;

class NotTeamLeaderException extends Exception
{
    public function __construct(string $message = 'هذا الإجراء متاح فقط لقائد الفريق.')
    {
        parent::__construct($message, 403);
    }
}
