<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\AppRequest;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(){
        $stats = [
            'total_applications' => Application::count(),
            'total_users' => User::count(),
            'total_roles' => Role::count(),
            'pending_requests' => AppRequest::where('status', 'Pending')->count(),

            'applications' => Application::select('id', 'name', 'slug', 'is_active')->get(),
            'recent_users' => User::select('id', 'name', 'email')->latest()->take(5)->get(),
            'roles_with_count' => Role::withCount('users')->get(),
            'pending_requests_list' => AppRequest::with(['user', 'application'])
                ->where('status', 'Pending')
                ->latest()
                ->take(5)
                ->get()
                ->map(fn($req) => [
                    'id' => $req->id,
                    'user' => $req->user?->name ?? 'Unknown',
                    'application' => $req->application?->name ?? 'Unknown',
                    'status' => $req->status,
                    'created_at' => $req->created_at->diffForHumans(),

                ]),
            ];

            $user = auth()->user();

            return Inertia::render('Core/Dashboard', [
                'stats' => $stats,
                'auth' => ['user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                ]: null],
            ]);

    }

    public function stats(){
        $stats = [
            'total_applications' => Application::count(),
            'total_users' => User::count(),
            'total_roles' => Role::count(),
            'pending_requests' => AppRequest::where('status', 'Pending')->count(),

            'applications' => Application::select('id', 'name', 'slug', 'is_active')->get(),
            'recent_users' => User::select('id', 'name', 'email')->latest()->take(5)->get(),
            'roles_with_count' => Role::withCount('users')->get(),
            'pending_requests_list' => AppRequest::with(['user', 'application'])
                ->where('status', 'Pending')
                ->latest()
                ->take(5)
                ->get()
                ->map(fn($req) => [
                    'id' => $req->id,
                    'user' => $req->user?->name ?? 'Unknown',
                    'application' => $req->application?->name ?? 'Unknown',
                    'status' => $req->status,
                    'created_at' => $req->created_at->diffForHumans(),

                ]),
            ];

            return response()->json([
                'success' => true,
                'data' => $stats
            ]);
    }
    
}
