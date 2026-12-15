<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DepartmentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $departments = [
            ['department' => 'Operations', 'code' => 'Ops', 'description' => 'Operations Department'],
            ['department' => 'Sales & Business Development', 'code' => 'sbd', 'description' => 'Sales & Business Development Department'],
            ['department' => 'Finance', 'code' => 'finance', 'description' => 'Finance Department'],
            ['department' => 'Human Resources', 'code' => 'hr', 'description' => 'Human Resources Department'],
            ['department' => 'Recruitment', 'code' => 'recruitement', 'description' => 'Recruitment Department'],
            ['department' => 'Admin', 'code' => 'admin', 'description' => 'Admin Department'],
            ['department' => 'Training', 'code' => 'training', 'description' => 'Training Department'],
            ['department' => 'Information Technology', 'code' => 'IT', 'description' => 'IT Department'],
            ['department' => 'Workforce Management', 'code' => 'WFM', 'description' => 'Workforce Department'],
            ['department' => 'Digital Innovations and Optimization', 'code' => 'DIO', 'description' => 'Digital Innovations and Optimization Department'],
        ];

        DB::table('departments')->insert($departments);
    }
}
