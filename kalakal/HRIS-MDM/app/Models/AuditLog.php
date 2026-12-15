<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    protected $fillable = [
        'auditable_type',
        'auditable_id',
        'user_id',
        'event',
        'old_values',
        'new_values',
        'changed_fields',
        'ip_address',
        'user-agent',
    ];

    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
        'changed_fields' => 'array',
    ];

    public function auditable()
    {

        return $this->morphTo();

    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
