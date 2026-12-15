<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Application extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'slug', 'icon', 'description', 'path', 'approval_dept', 'is_active', 'created_by'];

    public function access(){

        return $this->hasMany(AppAccess::class);

    }

    public function requests(){
        
        return $this->hasMany(AppRequest::class);

    }

    public function creator(){

        return $this->belongsTo(User::class, 'created_by');

    }

    public function approvals()
    {
        return $this->hasMany(Approval::class);
    }

}
