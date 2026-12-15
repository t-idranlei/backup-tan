<?php

namespace App\Services;

use App\Models\AppAccess;
use App\Models\AppRequest;
use App\Models\Approval;

class ApprovalWorkflowService
{
    public function createAccessRequest(int $userId, int $applicationId, ?string $remarks = null): AppRequest
    {
        $request = AppRequest::create([
            'user_id' => $userId,
            'application_id' => $applicationId,
            'request_type' => 'Request Access',
            'status' => 'Pending',
            'remarks' => $remarks,
        ]);

        foreach (array_keys(Approval::LEVELS) as $level) {
            Approval::create([
                'application_id' => $applicationId,
                'request_id' => $request->id,
                'level' => $level,
                'status' => $level === 1 ? 'Pending' : 'Pending',
            ]);
        }

        return $request->load('approvals', 'application');
    }

    public function processApproval(Approval $approval, int $approverId, string $status, ?string $remarks = null): AppRequest
    {
        $approval->update([
            'approver_id' => $approverId,
            'status' => $status,
            'remarks' => $remarks,
            'acted_at' => now(),
        ]);

        $request = $approval->request()->with('approvals')->first();

        if (in_array($status, ['Rejected', 'Returned'])) {
            $request->update([
                'status' => $status === 'Rejected' ? 'Rejected' : 'Pending',
                'remarks' => $remarks,
            ]);

            return $request;
        }

        $nextLevel = $approval->level + 1;
        $hasNext = $request->approvals->contains('level', $nextLevel);

        if ($hasNext) {
            Approval::where('request_id', $request->id)
                ->where('level', $nextLevel)
                ->update(['status' => 'Pending']);
        } else {
            $request->update([
                'status' => 'Approved',
                'approved_by' => $approverId,
                'approved_at' => now(),
            ]);

            AppAccess::firstOrCreate(
                [
                    'user_id' => $request->user_id,
                    'application_id' => $request->application_id,
                ],
                [
                    'access_type' => 'Requestor',
                    'granted_by' => $approverId,
                ]
            );
        }

        return $request->fresh(['approvals', 'application', 'user']);
    }
}
