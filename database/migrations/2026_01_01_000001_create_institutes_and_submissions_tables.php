<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('institute_submissions', function (Blueprint $table) {
            $table->id();
            $table->string('institute_name');
            $table->string('category')->default('Tuition Institute');
            $table->string('district')->nullable();
            $table->string('logo_path')->nullable();
            $table->text('institute_description')->nullable();
            $table->string('owner_name');
            $table->string('owner_nic', 50);
            $table->string('owner_email');
            $table->string('owner_phone', 40);
            $table->unsignedInteger('estimated_classes')->nullable();
            $table->string('student_count')->nullable();
            $table->enum('status', ['pending', 'registered', 'rejected'])->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_notes')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('owner_email');
        });

        Schema::create('institutes', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('category')->default('Tuition Institute');
            $table->string('district')->nullable();
            $table->string('logo_path')->nullable();
            $table->text('description')->nullable();
            $table->string('owner_name');
            $table->string('owner_nic', 50);
            $table->string('owner_email');
            $table->string('owner_phone', 40);
            $table->unsignedInteger('estimated_classes')->nullable();
            $table->string('student_count_range')->nullable();
            $table->enum('status', ['active', 'inactive', 'suspended'])->default('active');
            $table->foreignId('submission_id')->nullable()->constrained('institute_submissions')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index('status');
        });

        Schema::table('institute_submissions', function (Blueprint $table) {
            $table->foreignId('registered_institute_id')
                ->nullable()
                ->after('review_notes')
                ->constrained('institutes')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('institute_submissions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('registered_institute_id');
        });
        Schema::dropIfExists('institutes');
        Schema::dropIfExists('institute_submissions');
    }
};
