<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'UniqueID')) {
                $table->string('UniqueID')->nullable()->after('id');
            }
            if (!Schema::hasColumn('users', 'UserAccess')) {
                $table->boolean('UserAccess')->default(1)->after('password');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'UniqueID')) {
                $table->dropColumn('UniqueID');
            }
            if (Schema::hasColumn('users', 'UserAccess')) {
                $table->dropColumn('UserAccess');
            }
        });
    }
};
