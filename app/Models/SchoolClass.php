<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class SchoolClass extends Model
{
    use HasFactory;

    protected $table = 'school_classes';

    protected $fillable = [
        'institute_id',
        'teacher_id',
        'grade_id',
        'subject_id',
        'name',
        'is_active',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * Auto-generate Class Name: Grade + Subject + Teacher Name (first part and second part).
     */
    public static function generateClassName(Grade $grade, Subject $subject, Teacher $teacher): string
    {
        return trim("{$grade->name} - {$subject->name} - {$teacher->short_name}");
    }

    public function institute(): BelongsTo
    {
        return $this->belongsTo(Institute::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    public function grade(): BelongsTo
    {
        return $this->belongsTo(Grade::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function paymentType(): HasOne
    {
        return $this->hasOne(ClassPaymentType::class, 'school_class_id');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(StudentClassEnrollment::class, 'school_class_id');
    }

    public function feePayments(): HasMany
    {
        return $this->hasMany(ClassFeePayment::class, 'school_class_id');
    }
}
