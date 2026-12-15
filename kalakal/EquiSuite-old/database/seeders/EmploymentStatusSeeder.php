<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EmploymentStatusSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $statuses = [
            ['name' => 'Full-time', 'slug' => 'full-time', 'description' => 'Regular full-time employee'],
            ['name' => 'Part-time', 'slug' => 'part-time', 'description' => 'Part-time employee'],
            ['name' => 'Contractual', 'slug' => 'contractual', 'description' => 'Contract-based employee'],
            ['name' => 'Intern', 'slug' => 'intern', 'description' => 'Intern / OJT'],
        ];

        DB::table('employment_statuses')->insert($statuses);
    }
}
