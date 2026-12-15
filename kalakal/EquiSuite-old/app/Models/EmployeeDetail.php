<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeDetail extends Model
{
    protected $table = 'employee_details';

    protected $fillable = [
        'user_id',
        'employee_id',
        'first_name',
        'last_name',
        'email',
        'department',
    ];

    public function user(){
        return $this->belongsTo(User::class);
    }

    public function employmentDetails()
    {
        return $this->hasOne(EmploymentDetail::class, 'employee_id');
    }
}
