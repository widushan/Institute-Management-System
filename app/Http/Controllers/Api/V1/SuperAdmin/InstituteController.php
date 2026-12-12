<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Institute;
use App\Models\InstituteSubmission;
use App\Models\User;
use App\Services\MediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class InstituteController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly MediaStorageService $media) {}

    public function index(Request $request): JsonResponse
    {
        $query = Institute::withCount([
            'admins',
            'adminAssistants',
            'subjects',
            'grades',
            'teachers',
            'schoolClasses',
            'students',
        ])->latest();

        if ($request->filled('status') && in_array($request->status, ['active', 'inactive', 'suspended'], true)) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('owner_name', 'like', "%{$search}%")
                    ->orWhere('owner_email', 'like', "%{$search}%")
                    ->orWhere('district', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('all')) {
            return $this->success($query->get());
        }

        $institutes = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($institutes->items(), 'Institutes retrieved.', 200, [
            'current_page' => $institutes->currentPage(),
            'last_page' => $institutes->lastPage(),
            'per_page' => $institutes->perPage(),
            'total' => $institutes->total(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'submission_id' => ['nullable', 'exists:institute_submissions,id'],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:2000'],
            'owner_name' => ['required', 'string', 'max:255'],
            'owner_nic' => ['required', 'string', 'max:50'],
            'owner_email' => ['required', 'email', 'max:255'],
            'owner_phone' => ['required', 'string', 'max:40'],
            'estimated_classes' => ['nullable', 'integer', 'min:1'],
            'student_count_range' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:active,inactive,suspended'],
            'logo' => ['nullable', 'file', 'mimes:png,jpg,jpeg,svg,webp', 'max:5120'],

            // Optional primary admin creation during institute registration
            'create_primary_admin' => ['nullable', 'boolean'],
            'admin_name' => ['required_if:create_primary_admin,true,1', 'nullable', 'string', 'max:255'],
            'admin_email' => [
                'required_if:create_primary_admin,true,1',
                'nullable',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'admin_password' => ['required_if:create_primary_admin,true,1', 'nullable', 'string', 'min:8'],
            'admin_nic' => ['nullable', 'string', 'max:50'],
            'admin_phone' => ['nullable', 'string', 'max:40'],
        ]);

        $logoPath = null;
        $uploadedNewLogo = false;
        if ($request->hasFile('logo')) {
            try {
                $logoPath = $this->media->storeImage($request->file('logo'), 'institutes/logos');
                $uploadedNewLogo = true;
            } catch (\Throwable $e) {
                report($e);

                return $this->error('Could not upload institute logo. Please try again.', 500);
            }
        } elseif (! empty($validated['submission_id'])) {
            $submission = InstituteSubmission::find($validated['submission_id']);
            if ($submission && $submission->logo_path) {
                $logoPath = $this->media->copyOrReuse($submission->logo_path, 'institutes/logos');
            }
        }

        try {
            $result = DB::transaction(function () use ($request, $validated, $logoPath) {

            $baseSlug = Str::slug($validated['name']);
            $slug = $baseSlug ?: 'institute';
            $counter = 1;
            while (Institute::withTrashed()->where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            $institute = Institute::create([
                'name' => $validated['name'],
                'slug' => $slug,
                'category' => $validated['category'] ?? 'Tuition Institute',
                'district' => $validated['district'] ?? null,
                'logo_path' => $logoPath,
                'description' => $validated['description'] ?? null,
                'owner_name' => $validated['owner_name'],
                'owner_nic' => $validated['owner_nic'],
                'owner_email' => strtolower(trim($validated['owner_email'])),
                'owner_phone' => $validated['owner_phone'],
                'estimated_classes' => $validated['estimated_classes'] ?? null,
                'student_count_range' => $validated['student_count_range'] ?? null,
                'status' => $validated['status'] ?? 'active',
                'submission_id' => $validated['submission_id'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            $primaryAdmin = null;
            if ($request->boolean('create_primary_admin')) {
                $primaryAdmin = User::create([
                    'name' => $validated['admin_name'] ?: $validated['owner_name'],
                    'email' => strtolower(trim($validated['admin_email'])),
                    'nic_no' => $validated['admin_nic'] ?? $validated['owner_nic'],
                    'contact_no' => $validated['admin_phone'] ?? $validated['owner_phone'],
                    'password' => Hash::make($validated['admin_password']),
                    'role' => User::ROLE_ADMIN,
                    'institute_id' => $institute->id,
                    'is_active' => true,
                    'created_by' => $request->user()->id,
                    'email_verified_at' => now(),
                ]);
            }

            if (! empty($validated['submission_id'])) {
                InstituteSubmission::where('id', $validated['submission_id'])->update([
                    'status' => InstituteSubmission::STATUS_REGISTERED,
                    'registered_institute_id' => $institute->id,
                    'reviewed_by' => $request->user()->id,
                    'reviewed_at' => now(),
                ]);
            }

            return [
                'institute' => $institute->loadCount(['admins', 'adminAssistants', 'teachers', 'students', 'schoolClasses']),
                'primary_admin' => $primaryAdmin,
            ];
            });
        } catch (\Throwable $e) {
            if ($uploadedNewLogo && $logoPath) {
                $this->media->delete($logoPath);
            }
            report($e);

            return $this->error('Failed to register institute. Please try again.', 500);
        }

        return $this->created($result, 'Institute registered successfully.');
    }

    public function show(Institute $institute): JsonResponse
    {
        $institute->loadCount([
            'admins',
            'adminAssistants',
            'subjects',
            'grades',
            'teachers',
            'schoolClasses',
            'students',
            'classPaymentTypes',
        ]);

        return $this->success($institute);
    }

    /**
     * Complete visibility for Super Admin into everything added by an institute's admins.
     */
    public function overview(Institute $institute): JsonResponse
    {
        $institute->loadCount([
            'admins',
            'adminAssistants',
            'subjects',
            'grades',
            'teachers',
            'schoolClasses',
            'students',
            'classPaymentTypes',
        ]);

        return $this->success([
            'institute' => $institute,
            'admins' => $institute->admins()->latest()->get(),
            'admin_assistants' => $institute->adminAssistants()->latest()->get(),
            'subjects' => $institute->subjects()->latest()->get(),
            'grades' => $institute->grades()->orderBy('level_order')->orderBy('name')->get(),
            'teachers' => $institute->teachers()->with(['grade:id,name', 'subject:id,name'])->withCount('schoolClasses')->latest()->get(),
            'classes' => $institute->schoolClasses()
                ->with(['teacher:id,title,full_name', 'grade:id,name', 'subject:id,name', 'paymentType'])
                ->withCount('enrollments')
                ->latest()
                ->get(),
            'students' => $institute->students()
                ->with(['enrollments.schoolClass:id,name'])
                ->latest()
                ->get(),
            'payment_types' => $institute->classPaymentTypes()
                ->with(['schoolClass:id,name,grade_id,subject_id,teacher_id', 'schoolClass.grade:id,name', 'schoolClass.subject:id,name', 'schoolClass.teacher:id,title,full_name'])
                ->latest()
                ->get(),
        ]);
    }

    public function update(Request $request, Institute $institute): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:2000'],
            'owner_name' => ['sometimes', 'required', 'string', 'max:255'],
            'owner_nic' => ['sometimes', 'required', 'string', 'max:50'],
            'owner_email' => ['sometimes', 'required', 'email', 'max:255'],
            'owner_phone' => ['sometimes', 'required', 'string', 'max:40'],
            'estimated_classes' => ['nullable', 'integer', 'min:1'],
            'student_count_range' => ['nullable', 'string', 'max:100'],
            'status' => ['sometimes', 'required', 'in:active,inactive,suspended'],
            'logo' => ['nullable', 'file', 'mimes:png,jpg,jpeg,svg,webp', 'max:5120'],
        ]);

        $oldLogoPath = $institute->logo_path;
        if ($request->hasFile('logo')) {
            try {
                $validated['logo_path'] = $this->media->storeImage($request->file('logo'), 'institutes/logos');
            } catch (\Throwable $e) {
                report($e);

                return $this->error('Could not upload institute logo. Please try again.', 500);
            }
        }
        unset($validated['logo']);

        $institute->update($validated);

        if ($oldLogoPath && isset($validated['logo_path']) && $oldLogoPath !== $validated['logo_path']) {
            $this->media->delete($oldLogoPath);
        }

        return $this->success($institute->fresh()->loadCount(['admins', 'adminAssistants', 'teachers', 'students', 'schoolClasses']), 'Institute updated successfully.');
    }

    public function toggleBlock(Institute $institute): JsonResponse
    {
        $isBlocking = $institute->status === 'active';
        $newStatus = $isBlocking ? 'suspended' : 'active';

        DB::transaction(function () use ($institute, $newStatus, $isBlocking) {
            $institute->update(['status' => $newStatus]);

            if ($isBlocking) {
                // Immediately revoke all active Sanctum sessions for users of this institute
                $userIds = $institute->users()->pluck('id');
                if ($userIds->isNotEmpty()) {
                    DB::table('personal_access_tokens')
                        ->where('tokenable_type', User::class)
                        ->whereIn('tokenable_id', $userIds)
                        ->delete();
                }
            }
        });

        return $this->success(
            $institute->fresh()->loadCount(['admins', 'adminAssistants', 'teachers', 'students', 'schoolClasses']),
            $isBlocking
                ? "Institute \"{$institute->name}\" has been blocked and all active user sessions were revoked."
                : "Institute \"{$institute->name}\" has been unblocked and restored to active."
        );
    }

    public function destroy(Institute $institute): JsonResponse
    {
        $institute->delete();

        return $this->success(null, 'Institute deleted successfully.');
    }
}
