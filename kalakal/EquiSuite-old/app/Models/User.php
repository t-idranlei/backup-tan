<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function employeeDetail()
    {
        return $this->hasOne(EmployeeDetail::class);
    }

    public function appAccess()
    {
        return $this->hasMany(AppAccess::class);
    }

    public function appRequests()
    {
        return $this->hasMany(AppRequest::class);
    }

    public function approvals()
    {
        return $this->hasMany(Approval::class, 'approval_eid');
    }

    public function departmentHead()
    {
        return $this->hasOne(Department::class, 'head_id');
    }

    public function employmentDetails()
    {
        return $this->hasOne(EmploymentDetail::class);
    }

    public function role()
    {
        return $this->belongsTo(Role::class);
    }
}