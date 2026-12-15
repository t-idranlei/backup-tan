<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employment_details', function (Blueprint $table) {
            $table->foreignId('employment_status_id')
                ->nullable()
                ->constrained('employment_statuses')
                ->nullOnDelete()
                ->after('employee_type');
        });
    }

    public function down(): void
    {
        Schema::table('employment_details', function (Blueprint $table) {
            $table->dropForeign(['employment_status_id']);
            $table->dropColumn('employment_status_id');
        });
    }
};