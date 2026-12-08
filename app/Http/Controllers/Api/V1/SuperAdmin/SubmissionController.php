<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\InstituteSubmission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubmissionController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = InstituteSubmission::with(['registeredInstitute:id,name,status'])
            ->latest();

        if ($request->filled('status') && in_array($request->status, ['pending', 'registered', 'rejected'], true)) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('institute_name', 'like', "%{$search}%")
                    ->orWhere('owner_name', 'like', "%{$search}%")
                    ->orWhere('owner_email', 'like', "%{$search}%")
                    ->orWhere('owner_nic', 'like', "%{$search}%")
                    ->orWhere('district', 'like', "%{$search}%");
            });
        }

        $submissions = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($submissions->items(), 'Submissions retrieved.', 200, [
            'current_page' => $submissions->currentPage(),
            'last_page' => $submissions->lastPage(),
            'per_page' => $submissions->perPage(),
            'total' => $submissions->total(),
        ]);
    }

    public function show(InstituteSubmission $submission): JsonResponse
    {
        $submission->load(['reviewer:id,name,email', 'registeredInstitute:id,name,slug,status']);

        return $this->success($submission);
    }

    /**
     * Returns structured pre-fill payload for "+ Add Institute" ("Move to Registration").
     */
    public function prefill(InstituteSubmission $submission): JsonResponse
    {
        return $this->success([
            'submission_id' => $submission->id,
            'status' => $submission->status,
            'name' => $submission->institute_name,
            'category' => $submission->category,
            'district' => $submission->district,
            'logo_path' => $submission->logo_path,
            'logo_url' => $submission->logo_url,
            'description' => $submission->institute_description,
            'owner_name' => $submission->owner_name,
            'owner_nic' => $submission->owner_nic,
            'owner_email' => $submission->owner_email,
            'owner_phone' => $submission->owner_phone,
            'estimated_classes' => $submission->estimated_classes,
            'student_count_range' => $submission->student_count,
        ], 'Submission prefill data ready.');
    }

    public function updateStatus(Request $request, InstituteSubmission $submission): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,registered,rejected'],
            'review_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $submission->update([
            'status' => $validated['status'],
            'review_notes' => $validated['review_notes'] ?? $submission->review_notes,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return $this->success($submission->fresh(), 'Submission status updated.');
    }

    public function destroy(InstituteSubmission $submission): JsonResponse
    {
        $submission->delete();

        return $this->success(null, 'Submission deleted.');
    }
}
