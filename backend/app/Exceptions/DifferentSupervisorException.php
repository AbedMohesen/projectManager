<?php

namespace App\Exceptions;

use Exception;

class DifferentSupervisorException extends Exception
{
    public function __construct(string $message = 'لا يمكن دعوة طالب مسجل لدى مشرف آخر. يشترط أن يكون جميع أعضاء الفريق مسجلين لدى المشرف نفسه (BR-01 / FR-12).')
    {
        parent::__construct($message, 422);
    }
}
