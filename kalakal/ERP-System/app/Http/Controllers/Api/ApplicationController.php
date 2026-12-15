<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppAccess;
use App\Models\Application;
use App\Models\AppRequest;
use Illuminate\Cache\RetrievesMultipleKeys;
use Illuminate\Http\Request;

class ApplicationController extends Controller
{
    public function index(){
        return response()->json([
            'success' => true,
            'data' => Application::with(['access', 'requests'])->get()
        ]);
    }

    public function show($id){

        $application = Application::with(['access', 'requests'])->find($id);
        if (!$application){
            return response()->json([
                'success' => false,
                'message' => 'App doesn not exist.'
            ],404);
        }
        return response()->json([
            'success' => true,
            'data' => $application
        ]);
    }

    public function store(Request $request)
    {

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:applications,slug',
            'icon' => 'nullable|string',
            'description' => 'nullable|string',
            'is_active' => 'boolean'
        ]);

        $application = Application::create([
            ...$validated,
            'created_by' => auth()->id() ?? 1,
        ]);

        return response()->json([
            'success' => true,
            'data' => $application
        ]);
    }

    public function update(Request $request, $id){
        $application = Application::find($id);
        if(!$application){
            return response()->json([
                'success' => false,
                'message' => 'Application does not exist',
            ], 404); 
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:applications,slug,' . $id,
            'icon' => 'nullable|string',
            'description' => 'nullable|string',
            'is_active' => 'boolean'
        ]);
        
        $application->update($validated);

        return response()->json([
            'success' => true,
            'data' => $application
        ]);
    }

    public function destroy($id){
        $application = Application::find($id);
        if(!$application){
            return response()->json([
                'success' => false,
                'message' => 'Application does not exist',
            ], 404); 
        }

        $application->delete();

        return response()->json([
            'success' => true,
            'message' => 'Application deleted successfully',
        ]);
    }

    public function access($id)
    {
        $application = Application::find($id);
        if(!$application){
            return response()->json([
                'success' => false,
                'message' => 'Application does not exist',
            ], 404); 
        }

        return response()->json([
            'success' => true,
            'data' => $application->access()->with('user')->get()
        ]);
    }

    public function addAccess(Request $request, $id){
        $application = Application::find($id);
        if(!$application){
            return response()->json([
                'success' => false,
                'message' => 'Application does not exist',
            ], 404); 
        }

        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'access_type' => 'required|in:Requestor,Approver,Viewer,App Manager',
        ]);

        $access = AppAccess::create([
            'application_id' => $id,
            'user_id' => $validated['user_id'],
            'access_type' => $validated['access_type'],
        ]);

        return response()->json([
            'success' => true,
            'data' => $access
        ], 201);
    }

    public function removeAccess($id, $userId){
        $access = AppAccess::where('application_id', $id)
            ->where('user_id', $userId)
            ->first();
        
        if(!$access){
            return response()->json([
            'success' => false,
            'message' => 'Access not found',
            ], 404); 
        }

        $access->delete();
        return response()->json([
            'success' => true,
            'message' => 'Access removed'
        ]);
    }

    public function requests($id){
        $application = Application::find($id);
        if(!$application){
            return response()->json([
                'success' => false,
                'message' => 'Application does not exist',
            ], 404); 
        }

        return response()->json([
            'success' => true,
            'data' => $application->requests()->with(['user', 'approver'])->get()            
        ]);
    }

    public function addRequest(Request $request, $id){

        $application = Application::find($id);
        if(!$application){
            return response()->json([
                'success' => false,
                'message' => 'Application does not exist',
            ], 404); 
        }

        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'request_type' => 'required|in:Access Request,New App Request',
            'remarks' => 'nullable|string',
        ]);

        $appRequest = AppRequest::create([
            'application_id' => $id,
            'user_id' => $validated['user_id'],
            'request_type' => $validated['request_type'],
            'remarks' => $validated['remarks'] ?? null,
            'status' => 'Pending'
        ]);

        return response()->json([
            'success' => true,
            'data' => $appRequest
        ], 201);
    }

    public function updateRequest(Request $request, $id, $requestId)
    {
        $appRequest = AppRequest::where('application_id', $id)->find($requestId);
        if(!$appRequest){
            return response()->json([
                'success' => false,
                'message' => 'Request not found'
            ], 404);
        }

        $validated = $request->validate([
            'status' => 'required|in:Pending,Approved,Rejected',
            'remarks' => 'nullable|string'
        ]);

        $appRequest->update([
            'status' => $validated['status'],
            'approved_by' => $validated['status'] === 'Approved' ? (auth()->id() ?? 1) : null,
            'approved_at' => $validated['status'] === 'Approved' ? now() : null,
            'remarks' => $validated['remarks'] ?? $appRequest->remarks,
        ]);

        return response()->json([
            'success' => true,
            'data' => $appRequest
        ]);
    }


}
