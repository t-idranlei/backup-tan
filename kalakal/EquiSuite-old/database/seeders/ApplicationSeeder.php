<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ApplicationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $apps = [
            [
                'application_name' => 'HRIS',
                'slug' => 'hris',
                'icon' => 'Users',
                'path' => '/hris',
                'description' => 'Employee records, attendance and payroll master data.',
                'is_active' => true,
                'approval_department' => 'Human Resources',
                'approval_eid' => '000001',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'application_name' => 'MRF',
                'slug' => 'mrf',
                'icon' => 'ClipboardList',
                'path' => '/mrf',
                'description' => 'Applicant Tracking Requirement',
                'is_active' => true,
                'approval_department' => 'Recruitment',
                'approval_eid' => '000001', 
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'application_name' => 'DMS',
                'slug' => 'dms',
                'icon' => 'FileText',
                'path' => '/dms',
                'description' => 'Document Shelf, Storage for Ledgers, BRDs, and upcoming important data',
                'is_active' => true,
                'approval_department' => 'Admin',
                'approval_eid' => '000001',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'application_name' => 'RFP',
                'slug' => 'rfp',
                'icon' => 'Wallet',
                'path' => '/dms',
                'description' => 'Scan-and-Feed invoice data to the system',
                'is_active' => true,
                'approval_department' => 'Finance',
                'approval_eid' => '000001',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        DB::table('applications')->insert($apps);

        $this->command->info('✅ Applications seeded successfully!');
    }
}
