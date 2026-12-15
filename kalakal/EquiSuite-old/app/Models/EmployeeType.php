<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeType extends Model
{
    protected $table = 'employee_types';

    protected $fillable = [
        'employee_type',
        'slug',
        'employee_tier',
        'description',
    ];

    public function employmentDetails()
    {
        return $this->hasMany(EmploymentDetail::class, 'employee_type');
    }
}
