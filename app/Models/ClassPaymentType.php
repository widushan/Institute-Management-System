<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClassPaymentType extends Model
{
    use HasFactory;

    protected $fillable = [
        'institute_id',
        'school_class_id',
        'full_card_amount',
        'half_card_amount',
        'free_card_amount',
        'currency',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'full_card_amount' => 'decimal:2',
            'half_card_amount' => 'decimal:2',
            'free_card_amount' => 'decimal:2',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (self $model): void {
            // Free Card is always strictly 0.00
            $model->free_card_amount = 0.00;
        });
    }

    public function institute(): BelongsTo
    {
        return $this->belongsTo(Institute::class);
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
