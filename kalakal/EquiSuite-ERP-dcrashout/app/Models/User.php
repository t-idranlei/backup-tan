<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'UniqueID',
        'name',
        'email',
        'password',
        'UserAccess'
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function roles(){
        return $this->belongsToMany(Role::class, 'user_class', 'user_id', 'role_id');
    }

    public function employeeDetails(){
        return $this->belongsToMany(EmployeeDetail::class, 'Email', 'Email');
    }

    public function appRequests(){
        return $this->belongsToMany(AppRequest::class, 'user_id');
    }

    public function hasRole($roleName){
        return $this->roles()->where('RoleName', $roleName)->exists();
    }

    public function isAdmin(){
        return $this->hasRole('Admin');
    }

    public function isL1() { return $this->hasRole('L1'); }
    public function isL2() { return $this->hasRole('L2'); }
    public function isL3() { return $this->hasRole('L3'); }
    public function isL4() { return $this->hasRole('L4'); }
    public function isAppManager() { return $this->hasRole('App Manager'); }
    
}
