<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeDetail extends Model
{
    use HasFactory;

    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [
        'EmployeeID',
        'FirstName',
        'LastName',
        'Email',
        'DepartmentID',
        'EmployeeTypeID',
    ];

    public function user(){
        return $this->belongsTo(User::class, 'Email', 'Email');
    }

    public function department(){
        return $this->belongsTo(Department::class, 'DepartmentID', 'UniwueID');
    }

    public function employeeType(){
        return $this->belongsTo(EmployeeType::class, 'EmployeeTypeID', 'UniqueID');
    }
}
