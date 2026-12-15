<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Application;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ApplicationController extends Controller
{
    public function index(){
        $applications = Application::paginate(10);

        return Inertia::render('Admin/Applications/Index', [
            'applications' => $applications
        ]);
    }

    public function create(){

        $applications = Application::all();
        return Inertia::render('Admin/Applications/Create');
    }

    public function store(Request $request){
        $validated = $request->validate([
            'AppName' => 'required|string|max:255|unique:applications,AppName',
            'AppDesc' => 'nullable|string',
            'Path' => 'required|string',
            'Icon' => 'required|string',
            'ApprovalID' => 'required|string',
            'ApprovalEID' => 'required|string',
            'is_active' => 'boolean'
        ]);

        Application::create($validated);

        return redirect()->route('admin.applications.index')
            ->with('success', 'Application Created Successfully');
    }

    public function show($id){
        $application = Application::findOrFail($id);

        return Inertia::render('Admin/Applications/Show', [
            'application' => $application
        ]);
    }

    public function edit($id){
        $application = Application::findOrFail($id);

        return Inertia::render('Admin/Applications/Edit', [
            'application' => $application
        ]);
    }

    public function update(Request $request, $id){
        $application = Application::findOrFail($id);
        $validated = $request->validate([
            'AppName' => 'required|string|max:255|unique:applications,AppName,' . $id. ',UniqueID',
            'AppDesc' => 'nullable|string',
            'Path' => 'required|string',
            'Icon' => 'required|string',
            'ApprovalID' => 'required|string',
            'ApprovalEID' => 'required|string',
            'is_active' => 'boolean'
        ]);

        $application->update($validated);

        return redirect()->route('admin.applications.index')
            ->with('success', 'Application Updated Successfully');
        
    }


    public function destroy($id){
        $application = Application::findOrFail($id);
        $application->delete();

        return redirect()->route('admin.applications.index')
            ->with('success', 'Application deleted successfully');
    }
        
    // public function adminIndex(){
    //     $applications = Application::all();

    //     return Inertia::render('Admin/Applications/Index', [
    //         'applications' => $applications,
    //     ]);
    // }
}
