<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $userId = DB::table('users')->insertGetId([
            'name' => 'System Admin',
            'username' => 'admin',
            'email' => 'admin@company.com',
            'password' => Hash::make('admin123'),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('employee_details')->insert([
            'user_id' => $userId,
            'employee_id' => '000001',
            'first_name' => 'System',
            'last_name' => 'Admin',
            'email' => 'admin@company.com',
            'department' => 'Digital Innovations and Optimization',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
