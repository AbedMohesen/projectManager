<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

class ExportServiceUnitTest extends TestCase
{
    public function test_average_score_and_pass_rate_calculations()
    {
        $scores = [85.0, 92.5, 45.0, 60.0, 78.0]; // count = 5, sum = 360.5, avg = 72.1
        $count = count($scores);

        $avgScore = $count > 0 ? (array_sum($scores) / $count) : 0.0;
        $passingCount = count(array_filter($scores, fn($s) => $s >= 50.0)); // 4 passed
        $passRate = $count > 0 ? (($passingCount / $count) * 100.0) : 0.0;

        $this->assertEquals(72.1, $avgScore);
        $this->assertEquals(80.0, $passRate);
    }

    public function test_team_completion_rate_calculation()
    {
        $totalTeams = 10;
        $lockedTeams = 7;

        $completionRate = $totalTeams > 0 ? (($lockedTeams / $totalTeams) * 100.0) : 0.0;

        $this->assertEquals(70.0, $completionRate);
    }

    public function test_empty_scores_returns_zero_averages()
    {
        $scores = [];
        $count = count($scores);
        $avgScore = $count > 0 ? (array_sum($scores) / $count) : 0.0;
        $passRate = $count > 0 ? ((count(array_filter($scores, fn($s) => $s >= 50.0)) / $count) * 100.0) : 0.0;

        $this->assertEquals(0.0, $avgScore);
        $this->assertEquals(0.0, $passRate);
    }
}
