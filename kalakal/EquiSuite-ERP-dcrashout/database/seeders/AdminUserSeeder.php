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
            'UniqueID' => 'ADMIN001',
            'Email' => 'admin@company.com',
            'name' => 'Admin',
            'Password' => Hash::make('password123'),
            'UserAccess' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $roleId = DB::table('roles')->where('RoleName', 'Admin')->first()->UniqueID;

        DB::table('user_roles')->insert([
            'user_id' => $userId,
            'role_id' => $roleId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $dept = DB::table('departments')->where('DeptName', 'DIO')->first();
        $empType = DB::table('employee_types')->where('EmployeeType', 'Full-Time')->first();

        DB::table('employee_details')->insert([
            'EmployeeID' => '123456',
            'FirstName' => 'System',
            'LastName' => 'Administrator',
            'Email' => 'admin@company.com',
            'DepartmentID' => $dept->UniqueID,
            'EmployeeTypeID' => $empType->UniqueID,
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }
}
