<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Teacher extends Model
{
    use HasFactory;

    public const TITLES = ['Mr', 'Mrs', 'Miss'];

    protected $fillable = [
        'institute_id',
        'user_id',
        'title',
        'full_name',
        'nic_no',
        'contact_no',
        'email',
        'grade_id',
        'subject_id',
        'is_active',
        'created_by',
    ];

    protected $appends = ['display_name', 'short_name'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function getDisplayNameAttribute(): string
    {
        return trim(($this->title ? $this->title . '. ' : '') . $this->full_name);
    }

    /**
     * First part and second part of teacher's full name (for auto-generated class names).
     */
    public function getShortNameAttribute(): string
    {
        $parts = preg_split('/\s+/', trim($this->full_name)) ?: [];
        return implode(' ', array_slice($parts, 0, 2));
    }

    public function institute(): BelongsTo
    {
        return $this->belongsTo(Institute::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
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

    public function schoolClasses(): HasMany
    {
        return $this->hasMany(SchoolClass::class);
    }
}
