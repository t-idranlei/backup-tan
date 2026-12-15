<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Core\AppRequestController;
use App\Http\Controllers\Core\ApplicationController;
use App\Http\Controllers\Core\DashboardController;
use App\Http\Controllers\Core\RoleController;
use App\Http\Controllers\Core\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/login', [LoginController::class, 'showLoginForm'])->name('login');
Route::post('/login', [LoginController::class, 'login']);

Route::middleware('auth')->group(function () {
    Route::get('/', fn () => redirect('/dashboard'));

    Route::get('/dashboard', [DashboardController::class, 'index'])->name('core.dashboard');
    Route::get('/user/dashboard', [AppRequestController::class, 'myRequests'])->name('user.dashboard');

    Route::resource('/core/applications', ApplicationController::class);
    Route::post('/core/applications/{id}/access', [ApplicationController::class, 'addAccess'])->name('core.applications.access.add');
    Route::delete('/core/applications/{id}/access/{user_id}', [ApplicationController::class, 'removeAccess'])->name('core.applications.access.remove');

    Route::resource('/core/users', UserController::class)->names('core.users');
    Route::resource('/core/roles', RoleController::class)->names('core.roles');

    Route::get('/core/access-requests', [AppRequestController::class, 'index'])->name('core.access-requests');
    Route::post('/core/access-requests', [AppRequestController::class, 'store'])->name('core.access-requests.store');
    Route::post('/core/approvals/{id}', [AppRequestController::class, 'approve'])->name('core.approvals.approve');

    Route::post('/logout', [LoginController::class, 'logout'])->name('logout');
});
