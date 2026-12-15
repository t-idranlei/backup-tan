<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('app_access', function (Blueprint $table) {
            $table->foreignId('granted_by')->nullable()->after('access_type')->constrained('users')->nullOnDelete();
        });

        DB::statement("ALTER TABLE app_access MODIFY access_type ENUM('Viewer', 'Requestor', 'Approver', 'App Manager', 'System Admin') NOT NULL");
    }

    public function down(): void
    {
        Schema::table('app_access', function (Blueprint $table) {
            $table->dropForeign(['granted_by']);
            $table->dropColumn('granted_by');
        });

        DB::statement("ALTER TABLE app_access MODIFY access_type ENUM('Requestor', 'Viewer', 'App Manager', 'System Admin') NOT NULL");
    }
};
