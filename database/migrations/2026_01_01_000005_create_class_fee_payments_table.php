<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('class_fee_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institute_id')->constrained('institutes')->cascadeOnDelete();
            $table->foreignId('school_class_id')->constrained('school_classes')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('enrollment_id')->nullable()->constrained('student_class_enrollments')->nullOnDelete();
            $table->string('billing_month', 7); // YYYY-MM
            $table->enum('payment_type', ['full_card', 'half_card', 'free_card'])->default('full_card');
            $table->decimal('amount', 10, 2)->default(0.00);
            $table->string('currency', 10)->default('LKR');
            $table->enum('payment_method', ['cash', 'bank_transfer', 'card', 'online', 'free_card'])->default('cash');
            $table->string('receipt_no', 50)->nullable();
            $table->timestamp('paid_at');
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['school_class_id', 'student_id', 'billing_month'], 'class_fee_unique_student_month');
            $table->index(['institute_id', 'school_class_id', 'billing_month'], 'class_fee_inst_class_month_idx');
            $table->index(['institute_id', 'student_id'], 'class_fee_inst_student_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_fee_payments');
    }
};
