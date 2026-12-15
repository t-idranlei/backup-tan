<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\EmployeeDetail;
use App\Models\EmployeeType;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index(){
        $users = User::with(['roles', 'employeeDetails.department', 'employeeDetails.employeeType'])->paginate(15);

        return Inertia::render('Sdmin/Users/Index', [
            'users' => $users,
        ]);
    }

    public function create(){
        $roles = Role::all();
        $departments = Department::all();
        $employeeTypes = EmployeeType::all();

        return Inertia::render('Admin/Users/Create', [
            'roles' => $roles,
            'departments' => $departments,
            'employeeTypes' => $employeeTypes,
        ]);
    }

    public function store(Request $request){
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'Email' => 'required|email|unique:users,Email',
            'Password' => 'required|string|min:8|confirmed',
            'role_id' => 'required|exists:roles,UniqueID',
            'EmployeeID' => 'required|string|unique:employee_details,EmployeeID',
            'FirstName' => 'required|string|max:255',
            'LastName' => 'required|string|max:255',
            'DepartmentID' => 'required|exists:departments,UniqueID',
            'EmployeeTypeID' => 'required|exists:employee_types,UniqueID',
        ]);

        $user = User::create([
            'UniqueID' => 'EMP' . str_pad(User::count() + 1, 5, '0', STR_PAD_LEFT),
            'name' => $validated['name'],
            'Email' => $validated['Email'],
            'Password' => Hash::make($validated['Password']),
            'UserAccess' => 1,
        ]);

        $user->roles()->attach($validated['role_id']);

        EmployeeDetail::create([
            'EmployeeID' => $validated['EmployeeID'],
            'FirstName' => $validated['FirstName'],
            'LastName' => $validated['LastName'],
            'Email' => $validated['Email'],
            'DepartmentID' => $validated['DepartmentID'],
            'EmployeeTypeID' => $validated['EmployeeTypeID'],
        ]);

        return redirect()->route('admin.users.index')
            ->with('success', 'User created successfully');
    }

    public function show($id){
        $user = User::with(['roles', 'employeeDetails'])->findOrFail($id);

        return Inertia::render('AdminUsers/Show', [
            'user' => $user,
        ]);
    }

    public function edit($id){
        $user = User::with(['roles', 'employeeDetails'])->findOrFail($id);
        $roles = Role::all();
        $departments = Department::all();
        $employeeTypes = EmployeeType::all();

        return Inertia::render('Admin/Users/Edit', [
            'user' => $user,
            'roles' => $roles,
            'departments' => $departments,
            'employeeTypes' => $employeeTypes,
        ]);
    }

    public function update(Request $request, $id){
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'Email' => 'required|email|unique:users,Email,' . $id,
            'role_id' => 'required|exists:roles,UniqueID',
            'FirstName' => 'required|string|max:255',
            'LastName' => 'required|string|max:255',
            'DepartmentID' => 'required|exists:departments,UniqueID',
            'EmployeeTypeID' => 'required|exists:employee_types,UniqueID',
        ]);

        $user->update([
            'name' => $validated['name'],
            'Email' => $validated['Email'],
        ]);

        $user->roles()->sync([$validated['role_id']]);

        $employeeDetails = EmployeeDetail::where('Email', $user->Email)->first();
        if ($employeeDetails) {
            $employeeDetails->update([
                'FirstName' => $validated['FirstName'],
                'LastName' => $validated['LastName'],
                'DepartmentID' => $validated['DepartmentID'],
                'EmployeeTypeID' => $validated['EmployeeTypeID'],
            ]);
        }

        return redirect()->route('admin.users.index')
            ->with('success', 'User updated successfully');
    }

    public function destroy($id){
        $user = User::findOrFail($id);
        $user->delete();

        return redirect()->route('admin.users.index')
            ->with('success', 'User deleted successfully');
    }



    // public function adminIndex(){
    //     $users = User::with(['roles', 'employeeDetails'])->get();

    //     return Inertia::render('Admin/Users/Index',[
    //         'users' => $users,
    //     ]);
    // }
}
