<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    /**
     * GET /api/employees
     * List all employees
     */
    public function index(Request $request)
    {
        
    $query = Employee::query();

    if($request->has('search') && !empty($request->search)){
        $search = $request->search;
        $query->where(function($q) use ($search){
            $q->where('name', 'LIKE', '%'.$search.'%')
            ->orWhere('eid', 'LIKE', '%'.$search.'%')
            ->orWhere('position_title', 'LIKE', '%'.$search.'%');
        });
    }
    
    if($request->has('status') && !empty($request->status)){
        $status = $request->status;
        $query->where('status', $status);
    }

    if($request->has('business_unit') && !empty($request->business_unit)){
        $business_unit = $request->business_unit;
        $query->where('business_unit', $business_unit);
    }

    if($request->has('campaigns') && !empty($request->campaigns)){
        $campaigns = $request->campaigns;
        $query->where('campaigns', $campaigns);
    }

    if($request->has('location') && !empty($request->location)){
        $location = $request->location;
        $query->where('location', $location);
    }

    if($request->has('gender') && !empty($request->gender)){
        $gender = $request->gender;
        $query->where('gender', $gender);
    }


    if($request->has('t_grp') && !empty($request->t_grp)){
        $t_grp = $request->t_grp;
        $query->where('t_grp', $t_grp);
    }


    $sortField = $request->get('sort_by','id');
    $sortOrder = $request->get('sort_order','desc');
    $allowedFields = ['id', 'name', 'eid', 'status', 'business_unit', 'hired_date', 'position_title'];

    if (in_array($sortField, $allowedFields)){
        $query->orderBy($sortField, $sortOrder);
    }

    $perPage = $request->get('per_page', 20);
    $employees = $query->paginate($perPage);

    return response()->json([
        'success' => true,
        'message' => 'Employees fetched successfully!',
        'data' => $employees
    ]);
}

    /**
     * POST /api/employees
     * Create new employee
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'eid' => 'required|integer|unique:employees,eid',
            'name' => 'required|string|max:100',
            'status' => 'nullable|string|max:50',
            'business_unit' => 'nullable|string|max:100',
            'services' => 'nullable|string|max:100',
            'campaigns' => 'required|string|max:100',
            'hired_date'=> 'nullable|date',
            'hire_month'=>'nullable|string',
            'employee_status' => 'nullable|string|max:20',
            'termination_date'=> 'nullable|date',
            'termination_month'=> 'nullable|string',
            'reason_for_leaving' => 'nullable|string|max:255',
            'location' => 'nullable|string',
            'gender' => 'nullable|string|max:10',
            'rank' => 'nullable|string|max:30',
            'appraisal_cycle' => 'nullable|string|max:50',
            't_rel' => 'nullable|string|max:100',
            't_grp' => 'nullable|string|max:50',
            'position_title' => 'required|string|max:100',
            'year_hire' => 'nullable|string|max:10',
            'profile' => 'nullable|string'
        ]);

        $employee = Employee::create($validated);
        return response()->json([
            'success' => true,
            'message' => 'Employee created successfully!',
            'data' => $employee
        ], 201);
    }

    /**
     * GET /api/employees/{id}
     * Get specific employee
     */
    public function show(string $id)
    {
        $employee = Employee::where('eid',$id)->orWhere('id', $id)->first();

        if(!$employee){
            return response()->json([
               'success' => false,
               'message' => 'Employee not found' 
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => $employee
        ]);
    }

    /**
     * GET /api/employees/filters
     * Get available filter options
     */
    public function filters(){
        
        return response()->json([
            'success' => true,
            'message' => 'Filters fetched successfully!',
            'data' => [
                'statuses' => Employee::select('status')
                    ->distinct()
                    ->whereNotNull('status')
                    ->pluck('status')
                    ->values(),

                'business_units' => Employee::select('business_unit')
                    ->distinct()
                    ->whereNotNull('business_unit')
                    ->where('business_unit', '!=', '')
                    ->pluck('business_unit')
                    ->map(fn($unit) => trim($unit))
                    ->values(),
                
                'locations' => Employee::select('location')
                    ->distinct()
                    ->whereNotNull('location')
                    ->pluck('location')
                    ->values(),
                
                'genders' => Employee::select('gender')
                    ->distinct()
                    ->whereNotNull('gender')
                    ->pluck('gender')
                    ->values(),
                
                'tenure_groups' => Employee::select('t_grp')
                    ->distinct()
                    ->whereNotNull('t_grp')
                    ->pluck('t_grp')
                    ->values(),
            ]
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $employee = Employee::where('eid',$id)->orWhere('id', $id)->first();

        if(!$employee){
            return response()->json([
               'success' => false,
               'message' => 'Employee not found' 
            ], 404);
        }

        $validated = $request->validate([
            'eid' => 'sometimes|integer|unique:employees,eid,' . $employee->id,
            'name' => 'sometimes|string|max:100',
            'status' => 'nullable|string|max:50',
            'business_unit' => 'nullable|string|max:100',
            'services' => 'nullable|string|max:100',
            'campaigns' => 'sometimes|string|max:100',
            'hired_date'=> 'nullable|date',
            'hire_month'=>'nullable|string',
            'employee_status' => 'nullable|string|max:20',
            'termination_date'=> 'nullable|date',
            'termination_month'=> 'nullable|string',
            'reason_for_leaving' => 'nullable|string|max:255',
            'location' => 'nullable|string',
            'gender' => 'nullable|string|max:10',
            'rank' => 'nullable|string|max:30',
            'appraisal_cycle' => 'nullable|string|max:50',
            't_rel' => 'nullable|string|max:100',
            't_grp' => 'nullable|string|max:50',
            'position_title' => 'sometimes|string|max:100',
            'year_hire' => 'nullable|string|max:10',
            'profile' => 'nullable|string'
        ]);

        $employee->update($validated);
        return response()->json([
            'success' => true,
            'message' => 'Employee updated successfully!',
            'data' => $employee
        ], 201);



    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $employee = Employee::where('eid',$id)->orWhere('id', $id)->first();

        if(!$employee){
            return response()->json([
               'success' => false,
               'message' => 'Employee not found' 
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Employee deleted successfully'
        ]);
    }
}
