<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EmployeeTypesTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('employee_types')->insert([
            ['EmployeeType' => 'Full-Time', 'Description' => 'Full-time Employee'],
            ['EmployeeType' => 'Part-Time', 'Description' => 'Part-time Employee'],
            ['EmployeeType' => 'Contractual', 'Description' => 'Contractual Employee'],
            ['EmployeeType' => 'Probationary', 'Description' => 'Probationary Employee'],
            ['EmployeeType' => 'Intern', 'Description' => 'Intern'],
        ]);
    }
}
