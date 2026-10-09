<?php

namespace App\Exceptions;

use Exception;

class TeamLockedException extends Exception
{
    public function __construct(string $message = 'الفريق مقفل، ولا يمكن إجراء تعديلات على تكوين الأعضاء بعد اكتمال النصاب.')
    {
        parent::__construct($message, 422);
    }
}
