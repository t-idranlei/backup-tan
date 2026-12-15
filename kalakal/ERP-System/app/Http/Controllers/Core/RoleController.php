<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class RoleController extends Controller
{
    public function index()
    {
        $roles = Role::withCount('users')->orderBy('name')->get();

        return Inertia::render('Core/Roles', [
            'roles' => $roles,
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function create()
    {
        return Inertia::render('Core/RoleCreate', [
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:roles,slug',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        Role::create([
            'name' => $validated['name'],
            'slug' => $validated['slug'] ?? Str::slug($validated['name']),
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return redirect()->route('core.roles')->with('success', 'Role created successfully.');
    }

    public function edit($id)
    {
        $role = Role::withCount('users')->findOrFail($id);

        return Inertia::render('Core/RoleEdit', [
            'role' => $role,
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function update(Request $request, $id)
    {
        $role = Role::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:roles,slug,' . $id,
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $role->update($validated);

        return redirect()->route('core.roles')->with('success', 'Role updated successfully.');
    }

    public function destroy($id)
    {
        $role = Role::withCount('users')->findOrFail($id);

        if ($role->users_count > 0) {
            return back()->withErrors(['role' => 'Cannot delete a role that is assigned to users.']);
        }

        $role->delete();

        return redirect()->route('core.roles')->with('success', 'Role deleted successfully.');
    }
}
