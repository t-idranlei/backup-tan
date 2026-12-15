<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppAccess extends Model
{
    protected $table = 'app_access';

    protected $fillable = [
        'application_id',
        'department_id',
        'employee_type_id',
        'access_type',
        'granted_by',
    ];

    public function application(){
        return $this->belongsTo(Application::class);
    }

    public function department(){
        return $this->belongsTo(Department::class);
    }

    public function employeeType(){
        return $this->belongsTo(EmployeeType::class);
    }

    public function grantedBy()
    {
        return $this->belongsTo(User::class, 'granted_by');
    }
}
