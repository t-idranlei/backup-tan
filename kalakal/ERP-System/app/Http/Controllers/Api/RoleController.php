<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;

class RoleController extends Controller
{
    public function index(){
        return response()->json([
            'success' => true,
            'data' => Role::all()
        ]);
    }
    
    public function assignRole(Request $request, $userId){

        $user = User::find($userId);
        if(!$user){
            return response()->json([
                'success' => false,
                'message' => 'Role not found',
            ], 404);
        }

        $validated = $request->validate([
            'role_id' => 'required|exists:roles,id'
        ]);

        $user->roles()->attach($validated['role_id']);

        return response()->json([
            'success' => true,
            'message' => 'Role assigned successfully',
            'data' => $user->roles
        ]);
    }

    public function removeRole($userId, $roleId){

        $user = User::find($userId);
        if(!$user){
            return response()->json([
                'success' => false,
                'message' => 'User not found',
            ], 404);
        }

        $user->roles()->detach($roleId);

        return response()->json([
            'success' => true,
            'message' => 'Role removed successfully',
            'data' => $user->roles
        ]);


    }
}
