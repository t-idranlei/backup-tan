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
        Schema::create('applications', function (Blueprint $table) {
            $table->id();
            $table->string('application_name');
            $table->string('description')->nullable();
            $table->string('slug')->unique();
            $table->string('path')->nullable();
            $table->string('icon')->nullable();
            $table->foreignId('app_manager_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('approval_department');
            $table->string('approval_eid');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('applications');
    }
};
