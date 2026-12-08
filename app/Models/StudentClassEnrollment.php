<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentClassEnrollment extends Model
{
    use HasFactory;

    public const PAYMENT_FULL = 'full_card';
    public const PAYMENT_HALF = 'half_card';
    public const PAYMENT_FREE = 'free_card';

    public const PAYMENT_TYPES = [
        self::PAYMENT_FULL,
        self::PAYMENT_HALF,
        self::PAYMENT_FREE,
    ];

    protected $fillable = [
        'institute_id',
        'student_id',
        'school_class_id',
        'payment_type',
        'enrolled_at',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'enrolled_at' => 'datetime',
        ];
    }

    public function institute(): BelongsTo
    {
        return $this->belongsTo(Institute::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'school_class_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
