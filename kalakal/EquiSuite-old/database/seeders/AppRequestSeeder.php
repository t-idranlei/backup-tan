<?php

namespace Database\Seeders;

use App\Models\Application;
use App\Models\AppRequest;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class AppRequestSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Skip creating applications - they already exist in database

        if(User::count() < 5){
            User::create([
                'name' => 'Joseph Riz',
                'email' => 'j.riz@company.com',
                'password' => bcrypt('password'),
            ]);
            User::create([
                'name' => 'Andy Bonifacio',
                'email' => 'a.boni@example.com',
                'password' => bcrypt('password'),
            ]);
            User::create([
                'name' => 'Anthony Luna',
                'email' => 'a.luna@example.com',
                'password' => bcrypt('password'),
            ]);
            User::create([
                'name' => 'Manu Jacinto',
                'email' => 'm.jacinto@example.com',
                'password' => bcrypt('password'),
            ]);
        }

        $users = User::all();
        $applications = Application::all();

        // Make sure we have at least 4 applications
        if($applications->count() >= 4) {
            $requests = [
                ['user_id' => $users[0]->id, 'application_id' => $applications[0]->id, 'request_type' => 'Request New Access', 'status' => 'approved'],
                ['user_id' => $users[1]->id, 'application_id' => $applications[1]->id, 'request_type' => 'Change Role', 'status' => 'approved'],
                ['user_id' => $users[2]->id, 'application_id' => $applications[2]->id, 'request_type' => 'Revoke Access', 'status' => 'rejected'],
                ['user_id' => $users[3]->id, 'application_id' => $applications[3]->id, 'request_type' => 'Request Access', 'status' => 'pending'],
            ];

            foreach ($requests as $req){
                AppRequest::create($req);
            }
        } else {
            $this->command->info('Not enough applications found. Need at least 4.');
        }
    }
}