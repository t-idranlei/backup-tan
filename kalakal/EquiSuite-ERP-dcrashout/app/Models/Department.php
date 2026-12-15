<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Department extends Model
{
    use HasFactory;
    
    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [

        'DeptName',
        'Description',
    ];

    public function employeeDetails(){
        return $this->hasMany(EmployeeDetail::class, 'DepartmentID', 'UniqueID');
    }
    public function appAccess(){
        return $this->hasMany(AppAccess::class, 'DeptID', 'UniqueID');
    }
}
