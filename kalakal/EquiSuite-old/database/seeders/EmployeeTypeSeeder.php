<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EmployeeTypeSeeder extends Seeder
{
    public function run(): void
    {
        $types = [
            [
                'employee_type' => 'L1 Employee',
                'slug' => 'l1-employee',
                'employee_tier' => 'L1',
                'description' => 'Can view requests, but cannot approve.',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'employee_type' => 'L2 Employee',
                'slug' => 'l2-employee',
                'employee_tier' => 'L2',
                'description' => 'Can view, request, and approve L1–L2 requests.',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'employee_type' => 'L3 Employee',
                'slug' => 'l3-employee',
                'employee_tier' => 'L3',
                'description' => 'Can view, request, and approve L1–L3 requests.',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'employee_type' => 'L4 Employee',
                'slug' => 'l4-employee',
                'employee_tier' => 'L4',
                'description' => 'Can view, request, self-approve, and approve L1–L3 requests.',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        DB::table('employee_types')->insert($types);
    }
}