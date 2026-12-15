<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeType extends Model
{
    use HasFactory;

    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [
        'EmployeeType',
        'Description',
    ];

    public function employeeDetails(){
        return $this->hasMany(EmployeeDetail::class, 'EmployeeTypeID', 'UniqueID');
    }

    public function appAccess(){
        return $this->hasMany(AppAccess::class, 'EmployeeTypeID', 'UniqueID');
    }
}
