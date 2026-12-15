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
        Schema::create('employees', function (Blueprint $table) {
            
            $table->id();

            $table->integer('eid')->unique();
            $table->string('name',100);
            $table->string('status', 10)->nullable();
            $table->string('business_unit', 100)->nullable();
            $table->string('services', 100)->nullable();
            $table->string('campaigns',100);
            $table->date('hired_date')->nullable();
            $table->string('hire_month')->nullable();
            $table->string('employee_status', 20)->nullable();
            $table->date('termination_date')->nullable();
            $table->string('termination_month')->nullable();
            $table->string('reason_for_leaving', 255)->nullable();
            $table->string('location')->nullable();
            $table->string('gender',10)->nullable();
            $table->text('rank')->nullable();
            $table->string('appraisal_cycle', 50)->nullable();
            $table->string('t_rel', 100)->nullable();
            $table->string('t_grp', 50)->nullable();
            $table->string('position_title', 100);
            $table->string('year_hire', 10)->nullable();
            $table->text('profile')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('eid');
            $table->index('status');
            $table->index('business_unit');
            $table->index('position_title');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};
