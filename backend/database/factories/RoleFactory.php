<?php

namespace Database\Factories;

use App\Enums\UserRoleScope;
use App\Models\Role;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Role>
 */
class RoleFactory extends Factory
{
    protected $model = Role::class;

    public function definition(): array
    {
        $scope = $this->faker->randomElement(UserRoleScope::cases());

        return [
            'name'         => $scope->value,
            'display_name' => $scope->displayName(),
        ];
    }

    /**
     * Create a student role instance.
     */
    public function student(): static
    {
        return $this->state([
            'name'         => UserRoleScope::Student->value,
            'display_name' => UserRoleScope::Student->displayName(),
        ]);
    }

    /**
     * Create a supervisor role instance.
     */
    public function supervisor(): static
    {
        return $this->state([
            'name'         => UserRoleScope::Supervisor->value,
            'display_name' => UserRoleScope::Supervisor->displayName(),
        ]);
    }

    /**
     * Create an admin role instance.
     */
    public function admin(): static
    {
        return $this->state([
            'name'         => UserRoleScope::Admin->value,
            'display_name' => UserRoleScope::Admin->displayName(),
        ]);
    }
}
