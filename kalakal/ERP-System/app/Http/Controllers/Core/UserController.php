<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Role;
use App\Models\AppAccess;
use App\Models\Application;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with(['roles', 'appAccess.application']);

        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('email', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('status') && !empty($request->status)) {
            $query->where('status', $request->status);
        }

        $users = $query->latest()->paginate(10);

        $users->getCollection()->transform(function ($user) {
            $user->role_names = $user->roles->pluck('name')->implode(', ');
            $user->applications = $user->appAccess->map(function ($access) {
                return [
                    'id' => $access->application_id,
                    'name' => $access->application->name ?? 'Unknown',
                    'access_type' => $access->access_type,
                ];
            });
            $user->status = $user->status ?? 'Active';
            return $user;
        });

        $roles = Role::all();

        return Inertia::render('Core/Users', [
            'users' => $users,
            'roles' => $roles,
            'filters' => $request->only(['search', 'status']),
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function create()
    {
        $roles = Role::all();
        $applications = Application::all();

        return Inertia::render('Core/UserCreate', [
            'roles' => $roles,
            'applications' => $applications,
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'roles' => 'nullable|array',
            'applications' => 'nullable|array',
            'status' => 'nullable|string|in:Active,Inactive',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'status' => $validated['status'] ?? 'Active',
        ]);

        if (!empty($validated['roles'])) {
            $user->roles()->sync($validated['roles']);
        }

        if (!empty($validated['applications'])) {
            foreach ($validated['applications'] as $app) {
                AppAccess::create([
                    'user_id' => $user->id,
                    'application_id' => $app['application_id'],
                    'access_type' => $app['access_type'] ?? 'Viewer',
                ]);
            }
        }

        return redirect()->route('core.users')->with('success', 'User created successfully.');
    }

    public function edit($id)
    {
        $user = User::with(['roles', 'appAccess.application'])->findOrFail($id);
        $roles = Role::all();
        $applications = Application::all();

        return Inertia::render('Core/UserEdit', [
            'user' => $user,
            'roles' => $roles,
            'applications' => $applications,
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $id,
            'password' => 'nullable|string|min:8',
            'roles' => 'nullable|array',
            'applications' => 'nullable|array',
            'status' => 'nullable|string|in:Active,Inactive',
        ]);

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'status' => $validated['status'] ?? $user->status,
        ]);

        if ($request->filled('password')) {
            $user->update(['password' => Hash::make($validated['password'])]);
        }

        if (isset($validated['roles'])) {
            $user->roles()->sync($validated['roles']);
        }

        if (isset($validated['applications'])) {
            AppAccess::where('user_id', $user->id)->delete();
            foreach ($validated['applications'] as $app) {
                AppAccess::create([
                    'user_id' => $user->id,
                    'application_id' => $app['application_id'],
                    'access_type' => $app['access_type'] ?? 'Viewer',
                ]);
            }
        }

        return redirect()->route('core.users')->with('success', 'User updated successfully.');
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $user->delete();

        return redirect()->route('core.users')->with('success', 'User deleted successfully.');
    }
}