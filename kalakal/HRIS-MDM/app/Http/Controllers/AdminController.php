<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function dashboard()
    {
        $total = Employee::count();
        $active = Employee::where('status', 'Active')->count();
        $resigned = Employee::where('status', 'Resigned')->count();
        $onboarding = Employee::where('status', 'Onboarding')->count();

        $recentEmployees = Employee::latest()->take(10)->get();

        return view('admin.dashboard', compact('total', 'active', 'resigned', 'onboarding', 'recentEmployees'));
    }

    public function index(Request $request)
    {
        $query = Employee::query();

        if ($request->has('search') && !empty($request->search)){
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('eid', 'LIKE', "%{$search}%")
                  ->orWhere('position_title', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('status') && !empty($request->status)){
            $query->where('status', $request->status);
        }

        if ($request->has('business_unit') && !empty($request->business_unit)){
            $query->where('business_unit', $request->business_unit);
        }

        $employees = $query->latest()->paginate(20);

        $businessUnits = Employee::select('business_unit')
            ->distinct()
            ->whereNotNull('business_unit')
            ->pluck('business_unit')
            ->map(fn($unit) => trim($unit))
            ->toArray();
        
        return view('admin.employees', compact('employees', 'businessUnits'));
    }   
}
