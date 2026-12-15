<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Application extends Model
{
    
    protected $fillable = [
        'name',
        'slug',
        'icon',
        'repository',
        'is_active',
        'created_by',
    ];

    public function managers(){
        return $this->hasMany(AppManager::class);
    }
    public function requests(){
        return $this->hasMany(AppRequest::class);
    }
    public function permissions(){
        return $this->hasMany(AppAccess::class);
    }
}
