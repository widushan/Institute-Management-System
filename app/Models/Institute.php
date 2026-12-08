<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Institute extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'slug',
        'category',
        'district',
        'logo_path',
        'description',
        'owner_name',
        'owner_nic',
        'owner_email',
        'owner_phone',
        'estimated_classes',
        'student_count_range',
        'status',
        'submission_id',
        'created_by',
    ];

    protected $appends = ['logo_url'];

    protected function casts(): array
    {
        return [
            'estimated_classes' => 'integer',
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

    public function submission(): BelongsTo
    {
        return $this->belongsTo(InstituteSubmission::class, 'submission_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function admins(): HasMany
    {
        return $this->hasMany(User::class)->where('role', User::ROLE_ADMIN);
    }

    public function adminAssistants(): HasMany
    {
        return $this->hasMany(User::class)->where('role', User::ROLE_ADMIN_ASSISTANT);
    }

    public function subjects(): HasMany
    {
        return $this->hasMany(Subject::class);
    }

    public function grades(): HasMany
    {
        return $this->hasMany(Grade::class);
    }

    public function teachers(): HasMany
    {
        return $this->hasMany(Teacher::class);
    }

    public function schoolClasses(): HasMany
    {
        return $this->hasMany(SchoolClass::class);
    }

    public function students(): HasMany
    {
        return $this->hasMany(Student::class);
    }

    public function classPaymentTypes(): HasMany
    {
        return $this->hasMany(ClassPaymentType::class);
    }
}
