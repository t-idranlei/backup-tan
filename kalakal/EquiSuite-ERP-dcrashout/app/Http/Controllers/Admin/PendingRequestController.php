<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AppRequest;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PendingRequestController extends Controller
{
    public function index()
    {
        $requests = AppRequest::with(['user', 'application'])
            ->where('status', 'pending')
            ->get();

        return Inertia::render('Admin/PendingRequests/Index', [
            'requests' => $requests,
        ]);
    }

    public function show($id)
    {
        $request = AppRequest::with(['user', 'application'])->findOrFail($id);

        return Inertia::render('Admin/PendingRequests/Show', [
            'request' => $request,
        ]);
    }

    public function approve($id)
    {
        $request = AppRequest::findOrFail($id);
        $request->update(['status' => 'approved']);

        return redirect()->route('admin.pending-requests.index')
            ->with('success', 'Request approved successfully.');
    }

    public function reject($id)
    {
        $request = AppRequest::findOrFail($id);
        $request->update(['status' => 'rejected']);

        return redirect()->route('admin.pending-requests.index')
            ->with('success', 'Request rejected successfully.');
    }
}