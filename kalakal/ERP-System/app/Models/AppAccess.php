<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppAccess extends Model
{
    protected $table = 'app_access';
    protected $fillable = ['application_id', 'user_id', 'access_type', 'granted_by'];

    public function application()
    {
        return $this->belongsTo(Application::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function grantedBy()
    {
        return $this->belongsTo(User::class, 'granted_by');
    }
}
