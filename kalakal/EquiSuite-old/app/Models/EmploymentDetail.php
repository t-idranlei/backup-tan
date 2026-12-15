<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmploymentDetail extends Model
{
    protected $table = 'employment_details';

    protected $fillable = [
        'employee_id',
        'employee_type',
        'status',
        'hired_date',
        'temporary_eid',
        'employment_status_id',
    ];

    public function employeeDetail(){
        return $this->belongsTo(EmployeeDetail::class, 'employee_id');
    }

    public function employeeType(){
        return $this->belongsTo(EmployeeType::class, 'employee_type');
    }

    public function employmentStatus(){
        return $this->belongsTo(EmploymentStatus::class);
    }
}
