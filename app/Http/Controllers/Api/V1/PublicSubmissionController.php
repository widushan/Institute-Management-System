<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\InstituteSubmission;
use App\Services\MediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSubmissionController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly MediaStorageService $media) {}

    /**
     * Public onboarding endpoint consumed by https://instivra.vercel.app/request-institute
     * Accepts both camelCase (from Next.js form) and snake_case field names.
     */
    public function store(Request $request): JsonResponse
    {
        // Normalize camelCase keys from Marketing-Web form into snake_case
        $normalized = [
            'institute_name' => $request->input('institute_name', $request->input('instituteName')),
            'category' => $request->input('category', 'Tuition Institute'),
            'district' => $request->input('district'),
            'institute_description' => $request->input('institute_description', $request->input('instituteDescription')),
            'owner_name' => $request->input('owner_name', $request->input('ownerName')),
            'owner_nic' => $request->input('owner_nic', $request->input('ownerNic')),
            'owner_email' => strtolower(trim((string) $request->input('owner_email', $request->input('ownerEmail')))),
            'owner_phone' => $request->input('owner_phone', $request->input('ownerPhone')),
            'estimated_classes' => $request->input('estimated_classes', $request->input('estimatedClasses')),
            'student_count' => $request->input('student_count', $request->input('studentCount')),
        ];

        $request->merge($normalized);

        $validated = $request->validate([
            'institute_name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'institute_description' => ['nullable', 'string', 'max:2000'],
            'owner_name' => ['required', 'string', 'max:255'],
            'owner_nic' => ['required', 'string', 'max:50'],
            'owner_email' => ['required', 'email', 'max:255'],
            'owner_phone' => ['required', 'string', 'max:40'],
            'estimated_classes' => ['nullable', 'integer', 'min:1', 'max:10000'],
            'student_count' => ['nullable', 'string', 'max:100'],
            'logo' => ['nullable', 'file', 'mimes:png,jpg,jpeg,svg,webp', 'max:5120'],
        ]);

        $logoPath = null;
        if ($request->hasFile('logo')) {
            try {
                $logoPath = $this->media->storeImage($request->file('logo'), 'submissions/logos');
            } catch (\Throwable $e) {
                report($e);

                return $this->error('Could not upload institute logo. Please try again.', 500);
            }
        }

        $submission = InstituteSubmission::create([
            'institute_name' => $validated['institute_name'],
            'category' => $validated['category'] ?: 'Tuition Institute',
            'district' => $validated['district'] ?? null,
            'logo_path' => $logoPath,
            'institute_description' => $validated['institute_description'] ?? null,
            'owner_name' => $validated['owner_name'],
            'owner_nic' => $validated['owner_nic'],
            'owner_email' => $validated['owner_email'],
            'owner_phone' => $validated['owner_phone'],
            'estimated_classes' => $validated['estimated_classes'] ?? null,
            'student_count' => $validated['student_count'] ?? null,
            'status' => InstituteSubmission::STATUS_PENDING,
        ]);

        return $this->created($submission, 'Institute onboarding request received successfully.');
    }
}
