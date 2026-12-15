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
        'name',
        'email',
        'password',
        'unique_id',
        'pc_username',
        'first_name',
        'last_name',
        'employee_id',
        'department',
        'employee_type',
        'status',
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

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'user_roles');
    }

    public function appAccess()
    {
        return $this->hasMany(AppAccess::class);
    }
    public function appRequests()
    {
        return $this->hasMany(AppRequest::class);
    }
    public function hasRole($role)
    {
        if(is_string($role)){
            return $this->roles->contains('slug', $role);
        }

        return $this->roles->contains('id', $role);
    }

    public function hasAnyRole($roles)
    {
        if(is_array($roles)){
            foreach ($roles as $role){
                if ($this->hasRole($role)){
                        return true;
                }
            }
            return false;
        }
        return $this->hasRole($roles);
    }



}
