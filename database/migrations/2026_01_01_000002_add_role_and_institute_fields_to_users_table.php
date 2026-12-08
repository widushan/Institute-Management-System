<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', [
                'super_admin',
                'admin',
                'admin_assistant',
                'teacher',
                'student',
            ])->default('student')->after('password');
            $table->foreignId('institute_id')->nullable()->after('role')->constrained('institutes')->cascadeOnDelete();
            $table->string('title', 15)->nullable()->after('name');
            $table->string('nic_no', 50)->nullable()->after('email');
            $table->string('contact_no', 40)->nullable()->after('nic_no');
            $table->boolean('is_active')->default(true)->after('contact_no');
            $table->foreignId('created_by')->nullable()->after('is_active')->constrained('users')->nullOnDelete();
            $table->timestamp('last_login_at')->nullable()->after('created_by');

            $table->index(['institute_id', 'role']);
            $table->index(['institute_id', 'nic_no']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['institute_id', 'role']);
            $table->dropIndex(['institute_id', 'nic_no']);
            $table->dropConstrainedForeignId('created_by');
            $table->dropConstrainedForeignId('institute_id');
            $table->dropColumn(['role', 'title', 'nic_no', 'contact_no', 'is_active', 'last_login_at']);
        });
    }
};
