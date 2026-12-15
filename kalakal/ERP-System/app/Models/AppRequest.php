<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class AppRequest extends Model
{
    use SoftDeletes;

    protected $table = 'app_requests';
    protected $fillable = ['application_id', 'user_id', 'status', 'request_type', 'approved_by', 'approved_at', 'remarks'];

    public function application()
    {
        return $this->belongsTo(Application::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function approvals()
    {
        return $this->hasMany(Approval::class, 'request_id');
    }
}
