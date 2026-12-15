<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            ['name' => 'System Admin', 'slug' => 'system-admin', 'description' => 'Full system access'],
            ['name' => 'Admin Department', 'slug' => 'admin-department', 'description' => 'Department administrator'],
            ['name' => 'L1 Employee', 'slug' => 'l1-employee', 'description' => 'Level 1 Employee'],
            ['name' => 'L2 Employee', 'slug' => 'l2-employee', 'description' => 'Level 2 Employee'],
            ['name' => 'L3 Employee', 'slug' => 'l3-employee', 'description' => 'Level 3 Employee'],
            ['name' => 'L4 Employee', 'slug' => 'l4-employee', 'description' => 'Level 4 Employee'],
            ['name' => 'App Manager', 'slug' => 'app-manager', 'description' => 'Manages a specific application'],
        ];

        foreach ($roles as $role) {
            Role::firstOrCreate(['slug' => $role['slug']], $role);
        }
    }
}
