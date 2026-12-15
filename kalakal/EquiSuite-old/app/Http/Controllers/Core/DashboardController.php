<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\AppAccess;
use App\Models\Application;
use App\Models\AppRequest;
use App\Models\User;
use App\Models\Role;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(){

        $stats = [
            'total_applications' => Application::count(),
            'total_users' => User::count(),
            'total_roles' => Role::count(),
            'pending_requests' => AppRequest::where('status', 'pending')->count(),
            'applications_this_month' => Application::whereMonth('created_at', now()->month)->count(),
            'users_this_month' => User::whereMonth('created_at', now()->month)->count(),
            'recent_activity' => AppRequest::with(['user', 'application'])
                ->latest()
                ->take(5)
                ->get()
                ->map(fn($req) => [
                    'date' => $req->created_at->format('M d, H:i'),
                    'event' => ($req->application?->application_name ?? 'Unknown') . ': ' . $req->request_type,
                    'user' => $req->user?->name ?? 'Unknown',
                    'status' => $req->status,
                ]),
            'pending_approvals' => AppRequest::with(['user', 'application'])
                ->where('status', 'pending')
                ->latest()
                ->take(5)
                ->get()
                ->map(fn($req) => [
                    'name' => $req->user?->name ?? 'Unknown',
                    'description' => ($req->application?->application_name ?? 'Unknown') . ': ' . $req->request_type,
                    'id' => $req->id,
                ]),
            'total_records' => AppRequest::count(),
            'current_page' => 1,
            'per_page' => 5,
        ];

        dd($stats);
        
        return Inertia::render('Dashboard', [
            'stats' => $stats,
            'auth' => ['user' => auth()->user()],
        ]);
    }
}