<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\AppRequest;
use App\Models\Department;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(){
        $stats = [
            'total_users' => User::count(),
            'total_applications' => Application::count(),
            'pending_requests' => AppRequest::where('status', 'pending')->count(),
        ];

        $recentActivity = AppRequest::with(['user', 'application'])
            ->latest()
            ->limit(5)
            ->get();
        
        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'recentActivity' => $recentActivity,
        ]);
    }

    public function admin(){

        $stats = [
            'total_users' => User::count(),
            'total_applications' => Application::count(),
            'pending_requests' => AppRequest::where('status', 'pending')->count(),
            'total_departments' => Department::count()
        ];

        return Inertia::render('Admin/Dashboard',[
            'stats' => $stats,
        ]);

    }

}
