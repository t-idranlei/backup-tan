<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'name' => 'viewer',
                'display_name' => 'Viewer',
                'description' => 'Can only view and use applications, no modifications',
            ],
            [
                'name' => 'requestor',
                'display_name' => 'Requestor',
                'description' => 'Can create access requests',
            ],
            [
                'name' => 'approver',
                'display_name' => 'Approver',
                'description' => 'Can approve or reject requests',
            ],
            [
                'name' => 'app_manager',
                'display_name' => 'App Manager',
                'description' => 'Manages specific applications',
            ],
            [
                'name' => 'system_admin',
                'display_name' => 'System Admin',
                'description' => 'Full system administration access',
            ],
        ];

        foreach ($roles as $role) {
            Role::create($role);
        }
    }
}