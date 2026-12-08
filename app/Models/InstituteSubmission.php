<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class InstituteSubmission extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';
    public const STATUS_REGISTERED = 'registered';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'institute_name',
        'category',
        'district',
        'logo_path',
        'institute_description',
        'owner_name',
        'owner_nic',
        'owner_email',
        'owner_phone',
        'estimated_classes',
        'student_count',
        'status',
        'reviewed_by',
        'reviewed_at',
        'review_notes',
        'registered_institute_id',
    ];

    protected $appends = ['logo_url'];

    protected function casts(): array
    {
        return [
            'estimated_classes' => 'integer',
            'reviewed_at' => 'datetime',
        ];
    }

    public function getLogoUrlAttribute(): ?string
    {
        if (! $this->logo_path) {
            return null;
        }

        if (str_starts_with($this->logo_path, 'http://') || str_starts_with($this->logo_path, 'https://')) {
            return $this->logo_path;
        }

        return Storage::disk('public')->url($this->logo_path);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function registeredInstitute(): BelongsTo
    {
        return $this->belongsTo(Institute::class, 'registered_institute_id');
    }
}
