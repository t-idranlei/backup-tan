<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ApplicationsTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('applications')->insert([
            [
                'AppName' => 'HRIS',
                'AppDesc' => 'Human Resource Information System - Manage employees, attendance, and payroll',
                'Path' => '/applications/hris',
                'Icon' => 'Users',
                'ApprovalID' => 'HRIS_APPROVAL',
                'ApprovalEID' => 'HRIS_APPROVER',
                'is_active' => true,
            ],
            [
                'AppName' => 'MRF',
                'AppDesc' => 'Manpower Request Form - Manage job requisitions and hiring',
                'Path' => '/applications/mrf',
                'Icon' => 'Clipboard',
                'ApprovalID' => 'MRF_APPROVAL',
                'ApprovalEID' => 'MRF_APPROVER',
                'is_active' => true,
            ],
        ]);
    }
}
