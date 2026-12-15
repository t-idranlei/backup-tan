<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Role extends Model
{
    use HasFactory;

    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [
        'RoleName',
        'Description'
    ];

    public function users(){
        return $this->belongsToMany(User::class, 'user_roles', 'role_id', 'user_id', 'UniqueID');
    }
}
