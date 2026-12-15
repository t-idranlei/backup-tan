<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\AppAccess;
use App\Models\Application;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ApplicationController extends Controller
{
    public function index()
    {
        $applications = Application::with(['access', 'requests'])
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        $user = auth()->user();

        return Inertia::render('Core/Applications', [
            'applications' => $applications,
            'auth' => ['user' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ] : null],
        ]);
    }

    public function show($id)
    {
        $application = Application::with(['access.user', 'requests.user'])
            ->where(function ($query) use ($id) {
                $query->where('id', $id)->orWhere('slug', $id);
            })
            ->firstOrFail();

        $user = auth()->user();

        return Inertia::render('Core/ApplicationShow', [
            'application' => $application,
            'auth' => ['user' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ] : null],
        ]);
    }

    public function create()
    {
        $user = auth()->user();

        return Inertia::render('Core/ApplicationCreate', [
            'auth' => ['user' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ] : null],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:applications,slug',
            'icon' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $application = Application::create([
            ...$validated,
            'created_by' => auth()->id() ?? 1,
        ]);

        return redirect()->route('core.applications')
            ->with('success', 'Application Created Successfully!');
    }

    public function edit($id)
    {
        $application = Application::find($id);

        if (!$application) {
            abort(404, 'Application not found');
        }

        $user = auth()->user();

        return Inertia::render('Core/ApplicationEdit', [
            'application' => $application,
            'auth' => ['user' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ] : null],
        ]);
    }

    public function update(Request $request, $id)
    {
        $application = Application::find($id);

        if (!$application) {
            abort(404, 'Application not found');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:applications,slug,' . $id,
            'icon' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $application->update($validated);

        return redirect()->route('core.applications')
            ->with('success', 'Application updated successfully');
    }

    public function destroy($id)
    {
        $application = Application::find($id);

        if (!$application) {
            abort(404, 'Application not found');
        }

        $application->delete();

        return redirect()->route('core.applications')
            ->with('success', 'Application deleted successfully');
    }

    public function addAccess(Request $request, $id)
    {
        $application = Application::find($id);

        if (!$application) {
            if ($request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Application not found',
                ], 404);
            }

            abort(404);
        }

        $validated = $request->validate([
            'user_id' => 'nullable|string',
            'email' => 'required|email',
            'access_type' => 'required|in:Viewer,Requestor,Approver,App Manager,System Admin',
            'tier' => 'nullable|in:L1,L2,L3,L4',
        ]);

        $user = User::firstOrCreate(
            ['email' => $validated['email']],
            [
                'name' => $validated['user_id'] ?? explode('@', $validated['email'])[0],
                'password' => bcrypt('password'),
                'status' => 'Active',
            ]
        );

        $existingAccess = AppAccess::where('application_id', $id)
            ->where('user_id', $user->id)
            ->first();

        if ($existingAccess) {
            if ($request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'User already has access to this application.',
                ], 422);
            }

            return back()->withErrors(['email' => 'User already has access to this application.']);
        }

        $access = AppAccess::create([
            'application_id' => $id,
            'user_id' => $user->id,
            'access_type' => $validated['access_type'],
            'granted_by' => auth()->id(),
        ]);
        if (isset($validated['tier']) && $validated['tier']) {
            $roleMap = [
                'L1' => ['l1-employee'],
                'L2' => ['l2-employee'],
                'L3' => ['l3-employee'],
                'L4' => ['l4-employee'],
            ];
    
            if (isset($roleMap[$validated['tier']])) {
                foreach ($roleMap[$validated['tier']] as $slug) {
                    $role = Role::where('slug', $slug)->first();
                    if ($role && !$user->roles()->where('role_id', $role->id)->exists()) {
                        $user->roles()->attach($role->id);
                    }
                }
            }
        }
    
        $accessTypeMap = [
            'App Manager' => ['app-manager'],
            'System Admin' => ['system-admin'],
            'Approver' => ['l4-employee'],
        ];
    
        if (isset($accessTypeMap[$validated['access_type']])) {
            foreach ($accessTypeMap[$validated['access_type']] as $slug) {
                $role = Role::where('slug', $slug)->first();
                if ($role && !$user->roles()->where('role_id', $role->id)->exists()) {
                    $user->roles()->attach($role->id);
                }
            }
        }

        return $request->expectsJson()
            ? response()->json([
                'success' => true,
                'message' => 'Access added successfully!',
                'data' => $access,
            ], 201)
            : back()->with('success', 'Access added successfully!');
    }

    public function removeAccess(Request $request, $id, $userId)
    {
        $access = AppAccess::where('application_id', $id)
            ->where('user_id', $userId)
            ->first();

        if (!$access) {
            if ($request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access not found',
                ], 404);
            }

            return back()->withErrors(['access' => 'Access not found']);
        }

        $user = User::find($userId);
        $access->delete();

        $remainingAccess = AppAccess::where('user_id', $userId)->count();

        if ($remainingAccess === 0 && $user) {
            $tierRoles = Role::whereIn('slug', ['l1-employee', 'l2-employee', 'l3-employee', 'l4-employee'])->pluck('id');
            $user->roles()->detach($tierRoles);

            $appRoles = Role::whereIn('slug', ['app-manager', 'system-admin'])->pluck('id');
            $user->roles()->detach($appRoles);
        }

        return $request->expectsJson()
            ? response()->json([
                'success' => true,
                'message' => 'Access removed successfully',
            ])
            : back()->with('success', 'Access removed successfully');
    }
}