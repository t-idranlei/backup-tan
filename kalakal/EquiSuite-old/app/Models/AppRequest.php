<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppRequest extends Model
{
    protected $table = 'app_requests';

    protected $fillable = [
        'user_id',
        'application_id',
        'request_type',
        'status',
        'remarks',
        'approved_by',
        'approved_at',
    ];

    public function user(){
        return $this->belongsTo(User::class);
    }

    public function application(){
        return $this->belongsTo(Application::class);
    }

    public function approver(){
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function approvals(){
        return $this->hasMany(Approval::class, 'request_id');
    }
}
