<?php

namespace Tests\Unit;

use App\Models\SupervisorProfile;
use PHPUnit\Framework\TestCase;

class SupervisorCapacityTest extends TestCase
{
    public function test_supervisor_has_available_capacity_when_under_limit()
    {
        $profile = new SupervisorProfile([
            'capacity' => 10,
            'is_accepting_registrations' => true,
        ]);

        $activeStudentsCount = 6;
        $remainingQuota = $profile->capacity - $activeStudentsCount;
        $isAvailable = $profile->is_accepting_registrations && ($remainingQuota > 0);

        $this->assertTrue($isAvailable);
        $this->assertEquals(4, $remainingQuota);
    }

    public function test_supervisor_capacity_is_exhausted_when_limit_reached()
    {
        $profile = new SupervisorProfile([
            'capacity' => 8,
            'is_accepting_registrations' => true,
        ]);

        $activeStudentsCount = 8;
        $remainingQuota = max(0, $profile->capacity - $activeStudentsCount);
        $isAvailable = $profile->is_accepting_registrations && ($remainingQuota > 0);

        $this->assertFalse($isAvailable);
        $this->assertEquals(0, $remainingQuota);
    }

    public function test_supervisor_not_accepting_registrations_blocks_new_students()
    {
        $profile = new SupervisorProfile([
            'capacity' => 15,
            'is_accepting_registrations' => false,
        ]);

        $activeStudentsCount = 2;
        $canRegister = $profile->is_accepting_registrations && ($profile->capacity > $activeStudentsCount);

        $this->assertFalse($canRegister);
    }
}
