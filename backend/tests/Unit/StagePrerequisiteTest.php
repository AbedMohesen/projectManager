<?php

namespace Tests\Unit;

use App\Enums\SubmissionStatus;
use App\Models\Stage;
use App\Models\StageTemplate;
use App\Models\Submission;
use PHPUnit\Framework\TestCase;

class StagePrerequisiteTest extends TestCase
{
    public function test_stage_template_stages_data_sequence()
    {
        $template = new StageTemplate([
            'name' => 'قالب هندسة البرمجيات',
            'stages_data' => [
                ['name' => 'المقترح البحثي', 'order' => 1, 'weight' => 20],
                ['name' => 'المخطط الأولي والتصميم', 'order' => 2, 'weight' => 30],
                ['name' => 'التقرير النهائي والمناقشة', 'order' => 3, 'weight' => 50],
            ],
        ]);

        $stages = $template->stages_data;
        $this->assertCount(3, $stages);
        $this->assertLessThan($stages[1]['order'], $stages[0]['order']);
        $this->assertLessThan($stages[2]['order'], $stages[1]['order']);

        $totalWeight = array_sum(array_column($stages, 'weight'));
        $this->assertEquals(100, $totalWeight);
    }

    public function test_stage_is_locked_attribute()
    {
        $stage = new Stage([
            'name' => 'المرحلة الأولى',
            'is_locked' => true,
        ]);

        $this->assertTrue($stage->is_locked);
    }

    public function test_submission_status_enum_values()
    {
        $submission = new Submission([
            'status' => SubmissionStatus::Submitted,
        ]);

        $this->assertEquals('submitted', $submission->status->value);
        $this->assertEquals(SubmissionStatus::Submitted, $submission->status);
    }
}
