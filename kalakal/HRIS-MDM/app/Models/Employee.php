<?php

namespace App\Models;

use App\Traits\Auditable;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Employee extends Model
{
    use HasFactory, SoftDeletes, Auditable;

    protected $table = 'employees';

    protected $fillable = [
        'eid',
        'name',
        'status',
        'business_unit',
        'services',
        'campaigns',
        'hired_date',
        'hire_month',
        'employee_status',
        'termination_date',
        'termination_month',
        'reason_for_leaving',
        'location',
        'gender',
        'rank',
        'appraisal_cycle',
        't_rel',
        't_grp',
        'position_title',
        'year_hire',
        'profile',
    ];

    protected $casts = [
        'hired_date' => 'date',
        'termination_date' => 'date',
        'deleted_at' => 'datetime',
    ];

    protected static function booted(){
        static::created(function ($employee) {
            $employee->logAudit('created', null, $employee->getAttributes());
        });

        static::updated(function ($employee) {
            $old = $employee->getOriginal();
            $new = $employee->getAttributes();
            $changed = array_keys($employee->getDirty());

            $changed = array_diff($changed, ['created_by', 'updated_by', 'deleted_by', 'updated_at']);

            if (!empty($changed)) {
                $oldValues = collect($old)->only($changed)->toArray();
                $newValues = collect($new)->only($changed)->toArray();

                $employee->logAudit('updated', $oldValues, $newValues, $changed);
            }
        });

        static::deleted(function ($employee) {
            $employee->logAudit('deleted', $employee->getAttributes(), null);
        });

        static::restored(function ($employee) {
            $employee->logAudit('restored', null, $employee->getAttributes());
        });
    }
    

    public function getTRelAttribute(){
        if(!$this->hired_date){
            return null;
        }

        $hiredDate = Carbon::parse($this->hired_date);
        $endDate = $this->termination_date ?? Carbon::now();
        $diffInMonths = $hiredDate->diffInMonths($endDate);

        $years = (int) floor($diffInMonths / 12);
        $months = $diffInMonths % 12;

        if ($years > 0 && $months > 0){
            return "{$years} yr" . ($years > 1 ? 's': '') . ", {$months} mo" . ($months > 1 ? 's' : '');
        }
        elseif ($years > 0){
            return "{$years} yr" . ($years > 1 ? 's': '');
        }
        else{
            return "{$months} mo" . ($months > 1 ? 's' : '');
        }
    }

    public function getTGrpAttribute(){
        

        if(!empty($this->getRawOriginal('t_grp'))){
            return $this->getRawOriginal('t_grp');
        }

        if(!$this->hired_date){
            return null;
        }

        $hiredDate = Carbon::parse($this->hired_date);
        $endDate = $this->termination_date ? Carbon::parse($this->termination_date) : Carbon::now();

        $years = $hiredDate->diffInYears($endDate);

        if ($years < 1){
            return '< 1 Years';
        } 
        elseif ($years >= 1 && $years < 2){
            return '1 - 2 Years';
        }
        elseif ($years >= 2 && $years < 3){
            return '2 - 3 Years';
        }
        elseif ($years >= 3 && $years < 5){
            return '3 - 5 Years';
        }
        elseif ($years >= 5 && $years < 10){
            return '5 - 10 Years';
        }
        else{
            return '10+ years';
        }

    }

    public function getYearsOfServiceAttribute(){
        
        if(!$this->hired_date){
            return null;
        }
        
        $hiredDate = Carbon::parse($this->hired_date);
        $endDate = $this->termination_date ? Carbon::parse($this->termination_date) : Carbon::now();

        return $hiredDate->diffInYears($endDate);

    }

    public function getMonthsofServiceAttribute(){

        if(!$this->hired_date){
            return null;
        }
        
        $hiredDate = Carbon::parse($this->hired_date);
        $endDate = $this->termination_date ? Carbon::parse($this->termination_date) : Carbon::now();

        return (int) $hiredDate->diffInMonths($endDate);

    }

    public function scopeActive($query){
        
        return $query->where('status', 'Active');
    }

    public function scopeByBusinessUnit($query, $unit){

        return $query->where('business_unit', $unit);
    }
}
