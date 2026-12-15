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
        Schema::create('app_access', function (Blueprint $table) {
            $table->id('UniqueID');
            $table->foreignId('DeptID')->constrained('departments', 'UniqueID')->cascadeOnDelete();
            $table->foreignId('EmployeeTypeID')->constrained('employee_types', 'UniqueID')->cascadeOnDelete();
            $table->foreignId('ApplicationID')->constrained('applications', 'UniqueID')->cascadeOnDelete();
            $table->boolean('AccessGranted')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('app_access');
    }
};
