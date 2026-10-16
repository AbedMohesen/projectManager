<?php

namespace App\Enums;

enum RevisionRequestStatus: string
{
    case Open = 'open';
    case Resolved = 'resolved';
    case Cancelled = 'cancelled';
}
