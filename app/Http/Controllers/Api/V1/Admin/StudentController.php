<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Student;
use App\Models\StudentClassEnrollment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class StudentController extends Controller
{
    use ApiResponse;

    /**
     * Maximum allowed student avatar size in kilobytes (1 MB = 1024 KB).
     */
    private const MAX_AVATAR_KB = 1024;

    public function index(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $query = Student::where('institute_id', $instituteId)
            ->with([
                'institute:id,name,category,district,logo_path',
                'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id',
                'enrollments.schoolClass.grade:id,name',
                'enrollments.schoolClass.subject:id,name',
                'enrollments.schoolClass.teacher:id,title,full_name',
                'enrollments.schoolClass.paymentType',
            ])
            ->latest();

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('nic_no', 'like', "%{$search}%")
                    ->orWhere('contact_no', 'like', "%{$search}%")
                    ->orWhere('student_code', 'like', "%{$search}%");
            });
        }

        return $this->success($query->get(), 'Students retrieved.');
    }

    /**
     * Live duplicate check endpoint called onBlur of Student Email field.
     */
    public function checkDuplicate(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        $excludeId = $request->integer('exclude_id') ?: null;

        if (! $request->filled('email')) {
            return $this->error('Provide email to check.', 422);
        }

        $email = strtolower(trim($request->input('email')));

        $existingStudent = Student::where('institute_id', $instituteId)
            ->whereRaw('LOWER(email) = ?', [$email])
            ->when($excludeId, fn ($q) => $q->where('id', '!=', $excludeId))
            ->first();

        if ($existingStudent) {
            return $this->success([
                'exists' => true,
                'field' => 'email',
                'existing_student_id' => $existingStudent->id,
                'existing_student_name' => $existingStudent->full_name,
                'message' => "Email already exists in this institute for student: {$existingStudent->full_name}",
            ]);
        }

        $excludeUserId = $excludeId ? Student::where('id', $excludeId)->value('user_id') : null;
        $existingUser = User::whereRaw('LOWER(email) = ?', [$email])
            ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
            ->first();

        if ($existingUser) {
            return $this->success([
                'exists' => true,
                'field' => 'email',
                'existing_student_name' => $existingUser->name,
                'message' => "Email is already registered in the system for: {$existingUser->name}",
            ]);
        }

        return $this->success([
            'exists' => false,
            'field' => 'email',
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        $this->normalizeEnrollmentsInput($request);

        // Guard against PHP upload_max_filesize / broken upload errors gracefully without 500 crashes
        if ($request->files->has('avatar') && ! $request->file('avatar')?->isValid()) {
            return $this->error(
                'Avatar upload failed. Ensure the image is under 1MB and try again.',
                422,
                ['avatar' => ['Avatar image must be a valid image under 1MB.']]
            );
        }

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'nic_no' => ['nullable', 'string', 'max:50'],
            'contact_no' => ['required', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8'],
            'avatar' => [
                'nullable',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:' . self::MAX_AVATAR_KB,
                'dimensions:max_width=4000,max_height=4000',
            ],
            'enrollments' => ['required', 'array', 'min:1'],
            'enrollments.*.school_class_id' => [
                'required',
                'distinct',
                Rule::exists('school_classes', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'enrollments.*.payment_type' => ['required', Rule::in(StudentClassEnrollment::PAYMENT_TYPES)],
        ], [
            'avatar.max' => 'Student avatar image must be smaller than 1MB (1024 KB).',
            'avatar.image' => 'Student avatar must be a valid image file (JPG, PNG, or WEBP).',
            'avatar.mimes' => 'Student avatar must be a JPG, PNG, or WEBP image.',
            'avatar.dimensions' => 'Student avatar dimensions must not exceed 4000x4000 pixels.',
        ]);

        $email = strtolower(trim($validated['email']));

        $dupStudent = Student::where('institute_id', $instituteId)
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();
        if ($dupStudent) {
            return $this->error(
                "Email already exists in this institute for student: {$dupStudent->full_name}",
                422,
                ['email' => ["Email already exists in this institute for student: {$dupStudent->full_name}"]]
            );
        }

        $dupUser = User::whereRaw('LOWER(email) = ?', [$email])->first();
        if ($dupUser) {
            return $this->error(
                "Email is already registered in the system for: {$dupUser->name}",
                422,
                ['email' => ["Email is already registered in the system for: {$dupUser->name}"]]
            );
        }

        $avatarPath = null;
        if ($request->hasFile('avatar')) {
            try {
                $avatarPath = $request->file('avatar')->store("students/avatars/{$instituteId}", 'public');
            } catch (\Throwable $e) {
                report($e);
                return $this->error('Could not store avatar image safely. Please try again.', 500);
            }
        }

        try {
            $student = DB::transaction(function () use ($request, $validated, $instituteId, $email, $avatarPath) {
                $user = User::create([
                    'name' => trim($validated['full_name']),
                    'email' => $email,
                    'nic_no' => ! empty($validated['nic_no']) ? strtoupper(trim($validated['nic_no'])) : null,
                    'contact_no' => trim($validated['contact_no']),
                    'password' => Hash::make($validated['password']),
                    'role' => User::ROLE_STUDENT,
                    'institute_id' => $instituteId,
                    'is_active' => true,
                    'created_by' => $request->user()->id,
                    'email_verified_at' => now(),
                ]);

                $studentCode = $this->generateStudentCode($request->user()->institute?->name ?? 'STU', $instituteId);

                $student = Student::create([
                    'institute_id' => $instituteId,
                    'user_id' => $user->id,
                    'student_code' => $studentCode,
                    'avatar_path' => $avatarPath,
                    'full_name' => trim($validated['full_name']),
                    'nic_no' => ! empty($validated['nic_no']) ? strtoupper(trim($validated['nic_no'])) : null,
                    'contact_no' => trim($validated['contact_no']),
                    'email' => $email,
                    'is_active' => true,
                    'created_by' => $request->user()->id,
                ]);

                foreach ($validated['enrollments'] as $enrollment) {
                    StudentClassEnrollment::create([
                        'institute_id' => $instituteId,
                        'student_id' => $student->id,
                        'school_class_id' => $enrollment['school_class_id'],
                        'payment_type' => $enrollment['payment_type'],
                        'enrolled_at' => now(),
                        'status' => 'active',
                        'created_by' => $request->user()->id,
                    ]);
                }

                return $student;
            });
        } catch (\Throwable $e) {
            if ($avatarPath && Storage::disk('public')->exists($avatarPath)) {
                Storage::disk('public')->delete($avatarPath);
            }
            report($e);
            return $this->error('Failed to register student. Please try again.', 500);
        }

        return $this->created(
            $student->load([
                'institute:id,name,category,district,logo_path',
                'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id',
                'enrollments.schoolClass.paymentType',
            ]),
            'Student registered and enrolled successfully.'
        );
    }

    public function update(Request $request, Student $student): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        if ($student->institute_id !== $instituteId) {
            return $this->error('Student not found in your institute.', 404);
        }

        $this->normalizeEnrollmentsInput($request);

        if ($request->files->has('avatar') && ! $request->file('avatar')?->isValid()) {
            return $this->error(
                'Avatar upload failed. Ensure the image is under 1MB and try again.',
                422,
                ['avatar' => ['Avatar image must be a valid image under 1MB.']]
            );
        }

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'nic_no' => ['nullable', 'string', 'max:50'],
            'contact_no' => ['required', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['nullable', 'string', 'min:8'],
            'is_active' => ['sometimes', 'boolean'],
            'remove_avatar' => ['nullable', 'boolean'],
            'avatar' => [
                'nullable',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:' . self::MAX_AVATAR_KB,
                'dimensions:max_width=4000,max_height=4000',
            ],
            'enrollments' => ['required', 'array', 'min:1'],
            'enrollments.*.school_class_id' => [
                'required',
                'distinct',
                Rule::exists('school_classes', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'enrollments.*.payment_type' => ['required', Rule::in(StudentClassEnrollment::PAYMENT_TYPES)],
        ], [
            'avatar.max' => 'Student avatar image must be smaller than 1MB (1024 KB).',
            'avatar.image' => 'Student avatar must be a valid image file (JPG, PNG, or WEBP).',
            'avatar.mimes' => 'Student avatar must be a JPG, PNG, or WEBP image.',
            'avatar.dimensions' => 'Student avatar dimensions must not exceed 4000x4000 pixels.',
        ]);

        $email = strtolower(trim($validated['email']));

        $dupStudent = Student::where('institute_id', $instituteId)
            ->whereRaw('LOWER(email) = ?', [$email])
            ->where('id', '!=', $student->id)
            ->first();
        if ($dupStudent) {
            return $this->error(
                "Email already exists in this institute for student: {$dupStudent->full_name}",
                422,
                ['email' => ["Email already exists in this institute for student: {$dupStudent->full_name}"]]
            );
        }

        $dupUser = User::whereRaw('LOWER(email) = ?', [$email])
            ->where('id', '!=', $student->user_id)
            ->first();
        if ($dupUser) {
            return $this->error(
                "Email is already registered in the system for: {$dupUser->name}",
                422,
                ['email' => ["Email is already registered in the system for: {$dupUser->name}"]]
            );
        }

        $oldAvatar = $student->avatar_path;
        $newAvatarPath = $oldAvatar;

        if ($request->hasFile('avatar')) {
            try {
                $newAvatarPath = $request->file('avatar')->store("students/avatars/{$instituteId}", 'public');
            } catch (\Throwable $e) {
                report($e);
                return $this->error('Could not store avatar image safely. Please try again.', 500);
            }
        } elseif ($request->boolean('remove_avatar')) {
            $newAvatarPath = null;
        }

        DB::transaction(function () use ($request, $student, $validated, $instituteId, $email, $newAvatarPath) {
            $nic = ! empty($validated['nic_no']) ? strtoupper(trim($validated['nic_no'])) : null;

            $student->update([
                'full_name' => trim($validated['full_name']),
                'avatar_path' => $newAvatarPath,
                'nic_no' => $nic,
                'contact_no' => trim($validated['contact_no']),
                'email' => $email,
                'is_active' => $validated['is_active'] ?? $student->is_active,
            ]);

            $userData = [
                'name' => trim($validated['full_name']),
                'email' => $email,
                'nic_no' => $nic,
                'contact_no' => trim($validated['contact_no']),
                'is_active' => $validated['is_active'] ?? $student->is_active,
            ];
            if (! empty($validated['password'])) {
                $userData['password'] = Hash::make($validated['password']);
            }
            $student->user()->update($userData);

            // Sync enrollments
            $keepClassIds = collect($validated['enrollments'])->pluck('school_class_id')->all();
            $student->enrollments()->whereNotIn('school_class_id', $keepClassIds)->delete();

            foreach ($validated['enrollments'] as $enrollment) {
                StudentClassEnrollment::updateOrCreate(
                    [
                        'student_id' => $student->id,
                        'school_class_id' => $enrollment['school_class_id'],
                    ],
                    [
                        'institute_id' => $instituteId,
                        'payment_type' => $enrollment['payment_type'],
                        'status' => 'active',
                        'created_by' => $request->user()->id,
                    ]
                );
            }
        });

        // Clean up replaced/removed old avatar to avoid disk bloat
        if ($oldAvatar && $oldAvatar !== $newAvatarPath && Storage::disk('public')->exists($oldAvatar)) {
            Storage::disk('public')->delete($oldAvatar);
        }

        return $this->success(
            $student->fresh()->load([
                'institute:id,name,category,district,logo_path',
                'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id',
                'enrollments.schoolClass.paymentType',
            ]),
            'Student updated successfully.'
        );
    }

    public function destroy(Request $request, Student $student): JsonResponse
    {
        if ($student->institute_id !== $request->user()->institute_id) {
            return $this->error('Student not found in your institute.', 404);
        }

        $avatarPath = $student->avatar_path;

        DB::transaction(function () use ($student) {
            $user = $student->user;
            $student->delete();
            if ($user) {
                $user->tokens()->delete();
                $user->delete();
            }
        });

        if ($avatarPath && Storage::disk('public')->exists($avatarPath)) {
            Storage::disk('public')->delete($avatarPath);
        }

        return $this->success(null, 'Student deleted.');
    }

    /**
     * When FormData sends `enrollments` as a JSON string alongside a file upload,
     * decode it cleanly into an array before validation.
     */
    private function normalizeEnrollmentsInput(Request $request): void
    {
        $raw = $request->input('enrollments');
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $request->merge(['enrollments' => $decoded]);
            }
        }
    }

    /**
     * Generates a clean, unique Student Number like ABC20260001 (Institute initials + Year + Sequence).
     */
    private function generateStudentCode(string $instituteName, int $instituteId): string
    {
        $words = preg_split('/\s+/', strtoupper(preg_replace('/[^A-Za-z0-9\s]/', '', $instituteName))) ?: [];
        $initials = '';
        foreach ($words as $w) {
            if ($w !== '') {
                $initials .= $w[0];
            }
            if (strlen($initials) >= 3) {
                break;
            }
        }
        if (strlen($initials) < 2) {
            $initials = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $instituteName) ?: 'STU', 0, 3));
        }

        $year = now()->format('Y');
        $seq = Student::where('institute_id', $instituteId)->count() + 1;
        do {
            $code = $initials . $year . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
            $seq++;
        } while (Student::where('institute_id', $instituteId)->where('student_code', $code)->exists());

        return $code;
    }
}
