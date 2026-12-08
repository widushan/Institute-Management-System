<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class TeacherController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $query = Teacher::where('institute_id', $instituteId)
            ->with(['grade:id,name', 'subject:id,name'])
            ->withCount('schoolClasses')
            ->latest();

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('nic_no', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('contact_no', 'like', "%{$search}%");
            });
        }

        return $this->success($query->get(), 'Teachers retrieved.');
    }

    /**
     * Live duplicate check endpoint called onBlur of NIC No or Email field.
     */
    public function checkDuplicate(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        $excludeId = $request->integer('exclude_id') ?: null;

        if ($request->filled('nic_no')) {
            $nic = strtoupper(trim($request->input('nic_no')));
            $existing = Teacher::where('institute_id', $instituteId)
                ->whereRaw('UPPER(nic_no) = ?', [$nic])
                ->when($excludeId, fn ($q) => $q->where('id', '!=', $excludeId))
                ->first();

            if ($existing) {
                return $this->success([
                    'exists' => true,
                    'field' => 'nic_no',
                    'existing_teacher_id' => $existing->id,
                    'existing_teacher_name' => $existing->display_name,
                    'message' => "NIC No already exists in this institute for teacher: {$existing->display_name}",
                ]);
            }

            return $this->success([
                'exists' => false,
                'field' => 'nic_no',
            ]);
        }

        if ($request->filled('email')) {
            $email = strtolower(trim($request->input('email')));
            $existingTeacher = Teacher::where('institute_id', $instituteId)
                ->whereRaw('LOWER(email) = ?', [$email])
                ->when($excludeId, fn ($q) => $q->where('id', '!=', $excludeId))
                ->first();

            if ($existingTeacher) {
                return $this->success([
                    'exists' => true,
                    'field' => 'email',
                    'existing_teacher_id' => $existingTeacher->id,
                    'existing_teacher_name' => $existingTeacher->display_name,
                    'message' => "Email already exists in this institute for teacher: {$existingTeacher->display_name}",
                ]);
            }

            // Also check global users table so login email collisions are caught immediately
            $excludeUserId = $excludeId ? Teacher::where('id', $excludeId)->value('user_id') : null;
            $existingUser = User::whereRaw('LOWER(email) = ?', [$email])
                ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
                ->first();

            if ($existingUser) {
                return $this->success([
                    'exists' => true,
                    'field' => 'email',
                    'existing_teacher_name' => $existingUser->name,
                    'message' => "Email is already registered in the system for: {$existingUser->name}",
                ]);
            }

            return $this->success([
                'exists' => false,
                'field' => 'email',
            ]);
        }

        return $this->error('Provide nic_no or email to check.', 422);
    }

    public function store(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $validated = $request->validate([
            'title' => ['required', Rule::in(Teacher::TITLES)],
            'full_name' => ['required', 'string', 'max:255'],
            'nic_no' => ['required', 'string', 'max:50'],
            'contact_no' => ['required', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8'],
            'grade_id' => [
                'nullable',
                Rule::exists('grades', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'subject_id' => [
                'nullable',
                Rule::exists('subjects', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
        ]);

        $nic = strtoupper(trim($validated['nic_no']));
        $email = strtolower(trim($validated['email']));

        $dupNic = Teacher::where('institute_id', $instituteId)
            ->whereRaw('UPPER(nic_no) = ?', [$nic])
            ->first();
        if ($dupNic) {
            return $this->error(
                "NIC No already exists in this institute for teacher: {$dupNic->display_name}",
                422,
                ['nic_no' => ["NIC No already exists in this institute for teacher: {$dupNic->display_name}"]]
            );
        }

        $dupEmail = Teacher::where('institute_id', $instituteId)
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();
        if ($dupEmail) {
            return $this->error(
                "Email already exists in this institute for teacher: {$dupEmail->display_name}",
                422,
                ['email' => ["Email already exists in this institute for teacher: {$dupEmail->display_name}"]]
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

        $teacher = DB::transaction(function () use ($request, $validated, $instituteId, $nic, $email) {
            $user = User::create([
                'name' => trim($validated['full_name']),
                'title' => $validated['title'],
                'email' => $email,
                'nic_no' => $nic,
                'contact_no' => trim($validated['contact_no']),
                'password' => Hash::make($validated['password']),
                'role' => User::ROLE_TEACHER,
                'institute_id' => $instituteId,
                'is_active' => true,
                'created_by' => $request->user()->id,
                'email_verified_at' => now(),
            ]);

            return Teacher::create([
                'institute_id' => $instituteId,
                'user_id' => $user->id,
                'title' => $validated['title'],
                'full_name' => trim($validated['full_name']),
                'nic_no' => $nic,
                'contact_no' => trim($validated['contact_no']),
                'email' => $email,
                'grade_id' => $validated['grade_id'] ?? null,
                'subject_id' => $validated['subject_id'] ?? null,
                'is_active' => true,
                'created_by' => $request->user()->id,
            ]);
        });

        return $this->created($teacher->load(['grade:id,name', 'subject:id,name'])->loadCount('schoolClasses'), 'Teacher added successfully.');
    }

    public function update(Request $request, Teacher $teacher): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        if ($teacher->institute_id !== $instituteId) {
            return $this->error('Teacher not found in your institute.', 404);
        }

        $validated = $request->validate([
            'title' => ['required', Rule::in(Teacher::TITLES)],
            'full_name' => ['required', 'string', 'max:255'],
            'nic_no' => ['required', 'string', 'max:50'],
            'contact_no' => ['required', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['nullable', 'string', 'min:8'],
            'grade_id' => [
                'nullable',
                Rule::exists('grades', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'subject_id' => [
                'nullable',
                Rule::exists('subjects', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $nic = strtoupper(trim($validated['nic_no']));
        $email = strtolower(trim($validated['email']));

        $dupNic = Teacher::where('institute_id', $instituteId)
            ->whereRaw('UPPER(nic_no) = ?', [$nic])
            ->where('id', '!=', $teacher->id)
            ->first();
        if ($dupNic) {
            return $this->error(
                "NIC No already exists in this institute for teacher: {$dupNic->display_name}",
                422,
                ['nic_no' => ["NIC No already exists in this institute for teacher: {$dupNic->display_name}"]]
            );
        }

        $dupEmail = Teacher::where('institute_id', $instituteId)
            ->whereRaw('LOWER(email) = ?', [$email])
            ->where('id', '!=', $teacher->id)
            ->first();
        if ($dupEmail) {
            return $this->error(
                "Email already exists in this institute for teacher: {$dupEmail->display_name}",
                422,
                ['email' => ["Email already exists in this institute for teacher: {$dupEmail->display_name}"]]
            );
        }

        $dupUser = User::whereRaw('LOWER(email) = ?', [$email])
            ->where('id', '!=', $teacher->user_id)
            ->first();
        if ($dupUser) {
            return $this->error(
                "Email is already registered in the system for: {$dupUser->name}",
                422,
                ['email' => ["Email is already registered in the system for: {$dupUser->name}"]]
            );
        }

        DB::transaction(function () use ($teacher, $validated, $nic, $email) {
            $teacher->update([
                'title' => $validated['title'],
                'full_name' => trim($validated['full_name']),
                'nic_no' => $nic,
                'contact_no' => trim($validated['contact_no']),
                'email' => $email,
                'grade_id' => $validated['grade_id'] ?? null,
                'subject_id' => $validated['subject_id'] ?? null,
                'is_active' => $validated['is_active'] ?? $teacher->is_active,
            ]);

            $userData = [
                'name' => trim($validated['full_name']),
                'title' => $validated['title'],
                'email' => $email,
                'nic_no' => $nic,
                'contact_no' => trim($validated['contact_no']),
                'is_active' => $validated['is_active'] ?? $teacher->is_active,
            ];
            if (! empty($validated['password'])) {
                $userData['password'] = Hash::make($validated['password']);
            }
            $teacher->user()->update($userData);
        });

        return $this->success($teacher->fresh()->load(['grade:id,name', 'subject:id,name'])->loadCount('schoolClasses'), 'Teacher updated successfully.');
    }

    public function destroy(Request $request, Teacher $teacher): JsonResponse
    {
        if ($teacher->institute_id !== $request->user()->institute_id) {
            return $this->error('Teacher not found in your institute.', 404);
        }

        DB::transaction(function () use ($teacher) {
            $user = $teacher->user;
            $teacher->delete();
            if ($user) {
                $user->tokens()->delete();
                $user->delete();
            }
        });

        return $this->success(null, 'Teacher deleted.');
    }
}
