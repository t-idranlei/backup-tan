<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Application extends Model
{
    use HasFactory;

    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [
        'AppName',
        'AppDesc',
        'Path',
        'Icon',
        'ApprovalID',
        'ApprovalEID',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function appAccess(){
        return $this->hasMany(AppAccess::class, 'ApplicationID', 'UniqueID');
    }
    
    public function appRequests(){
        return $this->hasMany(AppRequest::class, 'application_id', 'UniqueID');
    }
}
