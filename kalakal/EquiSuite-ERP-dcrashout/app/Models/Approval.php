<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Approval extends Model
{
    use HasFactory;

    protected $primaryKey = 'UniqueID';
    public $incrementing = true;

    protected $fillable = [
        'RequestID',
        'ApprovalEID',
        'Reason',
        'status',
        'date',
        'Remarks',
    ];
}
