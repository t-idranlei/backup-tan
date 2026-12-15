<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Application extends Model
{
    use SoftDeletes;

    protected $table = 'applications';

    protected $fillable = [
        'application_name',
        'description',
        'slug',
        'path',
        'icon',
        'app_manager_id',
        'approval_department',
        'approval_eid',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function appManager()
    {
        return $this->belongsTo(User::class, 'app_manager_id');
    }

    public function access()
    {
        return $this->hasMany(AppAccess::class);
    }

    public function requests()
    {
        return $this->hasMany(AppRequest::class);
    }

    public function approvals()
    {
        return $this->hasMany(Approval::class);
    }
}