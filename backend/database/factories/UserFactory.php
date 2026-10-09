<?php

namespace Database\Factories;

use App\Enums\UserStatus;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected $model = User::class;

    public function definition(): array
    {
        return [
            'role_id'          => Role::factory(),
            'faculty_id'       => 1, // Placeholder until FacultyFactory exists in 1.0.3
            'department_id'    => null,
            'university_id'    => strtoupper(Str::random(3)) . $this->faker->numerify('######'),
            'university_email' => $this->faker->unique()->safeEmail(),
            'name'             => $this->faker->name(),
            'password'         => bcrypt('password'),
            'status'           => UserStatus::Active->value,
            'email_verified_at'=> now(),
            'last_login_at'    => null,
            'last_activity_at' => null,
            'remember_token'   => Str::random(10),
        ];
    }

    /**
     * Indicate that the user is pending activation.
     */
    public function pending(): static
    {
        return $this->state(['status' => UserStatus::Pending->value]);
    }

    /**
     * Indicate that the user is active.
     */
    public function active(): static
    {
        return $this->state(['status' => UserStatus::Active->value]);
    }

    /**
     * Indicate that the user is suspended.
     */
    public function suspended(): static
    {
        return $this->state(['status' => UserStatus::Suspended->value]);
    }

    /**
     * Create an unverified user.
     */
    public function unverified(): static
    {
        return $this->state(['email_verified_at' => null]);
    }
}
