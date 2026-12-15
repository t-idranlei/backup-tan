<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class LoginController extends Controller
{
    public function showLoginForm()
    {
        return Inertia::render('Auth/Login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
            'role' => 'required|in:user,admin',
        ]);

        $user = User::where('email', $credentials['username'])
            ->orWhere('pc_username', $credentials['username'])
            ->first();

        if ($user && Hash::check($credentials['password'], $user->password)) {
            if ($user->status === 'Inactive') {
                return back()->withErrors(['username' => 'Your account is inactive.']);
            }

            Auth::login($user);

            if ($credentials['role'] === 'admin') {
                if ($user->hasAnyRole(['system-admin', 'admin-department', 'app-manager'])) {
                    return redirect()->intended('/dashboard');
                }

                return back()->withErrors(['role' => 'You do not have admin access.']);
            }

            return redirect()->intended('/user/dashboard');
        }

        return back()->withErrors([
            'username' => 'Invalid credentials.',
        ]);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }
}
