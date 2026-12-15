<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Approval extends Model
{
    protected $fillable = [
        'application_id',
        'request_id',
        'approver_id',
        'level',
        'status',
        'remarks',
        'acted_at',
    ];

    protected function casts(): array
    {
        return [
            'acted_at' => 'datetime',
        ];
    }

    public const LEVELS = [
        1 => 'Department Head',
        2 => 'HR',
        3 => 'Finance',
        4 => 'President',
    ];

    public function application()
    {
        return $this->belongsTo(Application::class);
    }

    public function request()
    {
        return $this->belongsTo(AppRequest::class, 'request_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approver_id');
    }
}
