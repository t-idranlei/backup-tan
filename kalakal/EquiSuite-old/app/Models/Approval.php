<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Approval extends Model
{
    protected $table = 'approvals';

    protected $fillable = [
        'application_id',
        'request_id',
        'approval_eid',
        'reason',
        'status',
        'approved_at',
        'remarks',
    ];

    public function application(){
        return $this->belongsTo(Application::class);
    }

    public function request(){
        return $this->belongsTo(AppRequest::class, 'request_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approval_eid');
    }
}
