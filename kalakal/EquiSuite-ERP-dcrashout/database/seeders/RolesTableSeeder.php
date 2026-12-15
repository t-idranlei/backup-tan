<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RolesTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('roles')->insert([
            ['RoleName'=> 'Admin', 'Description' => 'System Administrator - Full access to all the features'],
            ['RoleName'=> 'L1', 'Description' => 'Level 1 Employee - Rank and File, SME - Requstor'],
            ['RoleName'=> 'L2', 'Description' => 'Level 2 Employee - Supervisor, Senior Supervisor - Requestor and Approver of Employees under their tier.'],
            ['RoleName'=> 'L3', 'Description' => 'Level 3 Employee - Assistant Manager - Requestor and Approver of Employees under their tier.'],
            ['RoleName'=> 'L4', 'Description' => 'Level 4 Employee - Manager, Senior Manager, AVP - Auto approves themselves as requestor and also an approver of Employees under their Tier.'],
            ['RoleName'=> 'App Manager', 'Description' => 'Manages specific applications'],
        ]);
    }
}
