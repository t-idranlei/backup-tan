<?php

use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Core\ApplicationController;
use App\Http\Controllers\Core\DashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

Route::get('/applications', [ApplicationController::class, 'index']);
Route::get('/applications/{id}', [ApplicationController::class, 'show']);
Route::post('/applications', [ApplicationController::class, 'store']);
Route::put('/applications/{id}', [ApplicationController::class, 'update']);
Route::delete('/applications/{id}', [ApplicationController::class, 'destroy']);


Route::get('/applications/{id}/access', [ApplicationController::class, 'access']);
Route::post('/applications/{id}/access', [ApplicationController::class, 'addAccess']);
Route::delete('/applications/{id}/access/{user_id}', [ApplicationController::class, 'removeAccess']);


Route::get('/applications/{id}/requests', [ApplicationController::class, 'requests']);
Route::post('/applications/{id}/requests', [ApplicationController::class, 'addRequest']);
Route::put('/applications/{id}/requests/{request_id}', [ApplicationController::class, 'updateRequest']);

Route::get('/roles', [RoleController::class, 'index']);
Route::post('/users/{id}/roles', [RoleController::class, 'assignRole']);
Route::delete('/users/{id}/roles/{role_id}', [RoleController::class, 'removeRole']);