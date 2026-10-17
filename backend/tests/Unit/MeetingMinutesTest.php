<?php

namespace Tests\Unit;

use App\Models\MeetingMinutes;
use PHPUnit\Framework\TestCase;

class MeetingMinutesTest extends TestCase
{
    public function test_meeting_minutes_attributes_and_content_integrity()
    {
        $minutes = new MeetingMinutes([
            'meeting_id' => 10,
            'author_id' => 5,
            'content' => 'تم استعراض نموذج معمارية النظام واعتماد المخطط الأولي.',
            'supervisor_note' => 'تمت المصادقة والموافقة على خطة العمل المقترحة.',
        ]);

        $this->assertEquals(10, $minutes->meeting_id);
        $this->assertEquals(5, $minutes->author_id);
        $this->assertStringContainsString('معمارية النظام', $minutes->content);
        $this->assertStringContainsString('تمت المصادقة', $minutes->supervisor_note);
    }

    public function test_supervisor_note_can_be_null_initially()
    {
        $minutes = new MeetingMinutes([
            'meeting_id' => 12,
            'author_id' => 6,
            'content' => 'محضر جلسة تشاورية مع الفريق.',
            'supervisor_note' => null,
        ]);

        $this->assertNull($minutes->supervisor_note);
        $this->assertNotEmpty($minutes->content);
    }
}
