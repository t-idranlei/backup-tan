<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Models\AppRequest;
use App\Models\Approval;
use App\Models\Application;
use App\Services\ApprovalWorkflowService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AppRequestController extends Controller
{
    public function __construct(private ApprovalWorkflowService $workflow)
    {
    }

    public function index()
    {
        $requests = AppRequest::with(['user', 'application', 'approvals'])
            ->latest()
            ->paginate(15);

        return Inertia::render('Core/AccessRequests', [
            'requests' => $requests,
            'auth' => ['user' => auth()->user()],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'application_id' => 'required|exists:applications,id',
            'remarks' => 'nullable|string',
        ]);

        $existing = AppRequest::where('user_id', auth()->id())
            ->where('application_id', $validated['application_id'])
            ->where('status', 'Pending')
            ->exists();

        if ($existing) {
            return back()->withErrors(['application_id' => 'You already have a pending request for this application.']);
        }

        $this->workflow->createAccessRequest(
            auth()->id(),
            $validated['application_id'],
            $validated['remarks'] ?? null
        );

        return back()->with('success', 'Access request submitted successfully.');
    }

    public function approve(Request $request, $id)
    {
        $approval = Approval::with('request')->findOrFail($id);

        $validated = $request->validate([
            'status' => 'required|in:Approved,Rejected,Returned',
            'remarks' => 'nullable|string',
        ]);

        if ($approval->status !== 'Pending') {
            return back()->withErrors(['status' => 'This approval has already been processed.']);
        }

        $this->workflow->processApproval(
            $approval,
            auth()->id(),
            $validated['status'],
            $validated['remarks'] ?? null
        );

        return back()->with('success', 'Approval updated successfully.');
    }

    public function myRequests()
    {
        $requests = AppRequest::with(['application', 'approvals.approver'])
            ->where('user_id', auth()->id())
            ->latest()
            ->get();

        $applications = Application::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('User/Dashboard', [
            'requests' => $requests,
            'applications' => $applications,
            'auth' => ['user' => auth()->user()],
        ]);
    }
}
