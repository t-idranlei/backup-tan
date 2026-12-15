<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DepartmentsTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('departments')->insert([
            ['DeptName'=> 'HR' , 'Description' =>'Human Resources Department'],
            ['DeptName'=> 'Business Dev', 'Description' =>'Sales and Business Development Department'],
            ['DeptName'=> 'Finance' , 'Description' =>'Finance Department'],
            ['DeptName'=> 'IT', 'Description' =>'Information Technology Department'],
            ['DeptName'=> 'Operations' , 'Description' =>'Operations Department'],
            ['DeptName'=> 'Admin', 'Description' =>'Admin Department'],
            ['DeptName'=> 'Recruitment', 'Description' =>'Recruitment Department'],
            ['DeptName'=> 'WFM', 'Description' =>'Workforce Management Department'],
            ['DeptName'=> 'Training', 'Description' =>'Training Department'],
            ['DeptName'=> 'DIO', 'Description' =>'Digital Innovations and Optimization Department'],
        ]);
    }
}
