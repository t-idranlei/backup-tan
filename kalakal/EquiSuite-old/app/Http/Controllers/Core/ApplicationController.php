<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\Application;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ApplicationController extends Controller
{
    public function index(){

        $applications = Application::all();

        return Inertia::render('Core/Applications/Index',[
            'applications' => $applications
        ]);
    }

    public function create(){
        return Inertia::render('Core/Applications/Create');
    }

    public function store(Request $request){
        
        $validated = $request->validate([
            'application_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'slug' => 'required|string|unique:applications',
            'path' => 'nullable|string',
            'icon' => 'nullable|string',
            'app_manager_id' => 'required|integer',
            'approval_department' => 'nullable|string',
            'approval_eid' => 'nullable|string',
            'is_active' => 'boolean'
        ]);

        Application::create($validated);

        return redirect()->route('applications.index');

    }

    public function show(Application $application){
        return Inertia::render('Core/Applications/Show',[
            'application' => $application
        ]);
    }

    public function edit(Application $application){

        return Inertia::render('Core/Applications/Edit',[
            'application' => $application
        ]);
    }

    public function update(Request $request, Application $application){
        
        $validated = $request->validate([
            'application_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'slug' => 'required|string|unique:applications,slug,' . $application->id,
            'path' => 'nullable|string',
            'icon' => 'nullable|string',
            'app_manager_id' => 'required|integer',
            'approval_department' => 'nullable|string',
            'approval_eid' => 'nullable|string',
            'is_active' => 'boolean'
        ]);

        $application->update($validated);

        return redirect()->route('applications.index');
    }

    public function destroy(Application $application){
        $application->delete();
        return redirect()->route('applications.index');
    }
}
