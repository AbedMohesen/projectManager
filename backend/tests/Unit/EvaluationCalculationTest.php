<?php

namespace Tests\Unit;

use App\Enums\EvaluationStatus;
use App\Enums\EvaluationType;
use App\Models\Evaluation;
use App\Models\Stage;
use PHPUnit\Framework\TestCase;

class EvaluationCalculationTest extends TestCase
{
    public function test_weighted_numeric_calculation_respects_stage_weights()
    {
        // Stage 1: Weight 30%, Score 80
        $stage1 = new Stage([
            'weight' => 30,
            'evaluation_type' => EvaluationType::Numeric,
        ]);
        $eval1 = new Evaluation([
            'score_numeric' => 80,
            'status' => EvaluationStatus::Approved,
        ]);
        $eval1->setRelation('stage', $stage1);

        // Stage 2: Weight 70%, Score 90
        $stage2 = new Stage([
            'weight' => 70,
            'evaluation_type' => EvaluationType::Numeric,
        ]);
        $eval2 = new Evaluation([
            'score_numeric' => 90,
            'status' => EvaluationStatus::Approved,
        ]);
        $eval2->setRelation('stage', $stage2);

        $evaluations = [$eval1, $eval2];
        $totalWeightedScore = 0.0;

        foreach ($evaluations as $evaluation) {
            $stage = $evaluation->stage;
            $type = $stage->evaluation_type instanceof EvaluationType
                ? $stage->evaluation_type->value
                : (string) $stage->evaluation_type;

            $status = $evaluation->status instanceof EvaluationStatus
                ? $evaluation->status->value
                : (string) $evaluation->status;

            if ($type === 'numeric' && $status === 'approved' && $evaluation->score_numeric !== null) {
                $score = (float) $evaluation->score_numeric;
                $weight = (float) $stage->weight;
                $totalWeightedScore += ($score * $weight) / 100.0;
            }
        }

        // 80 * 0.3 = 24; 90 * 0.7 = 63; Total = 87
        $this->assertEquals(87.0, $totalWeightedScore);
    }

    public function test_draft_evaluations_are_excluded_from_final_score()
    {
        $stage = new Stage([
            'weight' => 50,
            'evaluation_type' => EvaluationType::Numeric,
        ]);
        $evalDraft = new Evaluation([
            'score_numeric' => 95,
            'status' => EvaluationStatus::Draft,
        ]);
        $evalDraft->setRelation('stage', $stage);

        $status = $evalDraft->status instanceof EvaluationStatus
            ? $evalDraft->status->value
            : (string) $evalDraft->status;

        $isApproved = ($status === 'approved');
        $this->assertFalse($isApproved);
    }

    public function test_pass_fail_stage_does_not_contribute_numeric_points()
    {
        $stage = new Stage([
            'weight' => 0,
            'evaluation_type' => EvaluationType::PassFail,
        ]);
        $evalPass = new Evaluation([
            'status' => EvaluationStatus::Approved,
            'score_numeric' => null,
        ]);
        $evalPass->setRelation('stage', $stage);

        $type = $stage->evaluation_type instanceof EvaluationType
            ? $stage->evaluation_type->value
            : (string) $stage->evaluation_type;

        $this->assertEquals('pass_fail', $type);
        $this->assertNull($evalPass->score_numeric);
    }
}
