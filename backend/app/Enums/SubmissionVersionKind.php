<?php

namespace App\Enums;

enum SubmissionVersionKind: string
{
    case Original = 'original';
    case Latest = 'latest';
}
