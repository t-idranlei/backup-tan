<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AppAccess extends Model
{
    use HasFactory;

    protected $table = 'app_access';
    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [
        'DeptID',
        'EmployeeTypeID',
        'ApplicationID',
        'AccessGranted',
    ];

    protected $casts = [
        'AccessGranted' => 'boolean',
    ];

    public function department(){
        return $this->belongsTo(Department::class, 'DeptID', 'UniqueID');
    }

    public function employeeType(){
        return $this->belongsTo(EmployeeType::class, 'EmployeeTypeID', 'UniqueID');
    }

    public function application(){
        return $this->belongsTo(Application::class, 'ApplicationID', 'UniqueID');
    }
}
