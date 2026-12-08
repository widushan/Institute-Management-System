<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Institute;
use App\Models\InstituteSubmission;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AnalyticsReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    use ApiResponse;

    public function __construct(private AnalyticsReportService $analytics)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $billingMonth = $this->resolveBillingMonth($request);

        $stats = [
            'total_institutes' => Institute::count(),
            'active_institutes' => Institute::where('status', 'active')->count(),
            'blocked_institutes' => Institute::where('status', 'suspended')->count(),
            'pending_submissions' => InstituteSubmission::where('status', InstituteSubmission::STATUS_PENDING)->count(),
            'total_submissions' => InstituteSubmission::count(),
            'total_admins' => User::where('role', User::ROLE_ADMIN)->count(),
            'total_admin_assistants' => User::where('role', User::ROLE_ADMIN_ASSISTANT)->count(),
            'total_teachers' => Teacher::count(),
            'total_students' => Student::count(),
            'total_classes' => SchoolClass::count(),
        ];

        $recentSubmissions = InstituteSubmission::latest()->limit(5)->get();
        $recentInstitutes = Institute::withCount(['admins', 'adminAssistants', 'teachers', 'students', 'schoolClasses'])
            ->latest()
            ->limit(5)
            ->get();

        $platformFinance = $this->analytics->buildPlatformIncomeSummary($billingMonth);

        return $this->success([
            'billing_month' => $billingMonth,
            'stats' => $stats,
            'finance' => $platformFinance,
            'recent_submissions' => $recentSubmissions,
            'recent_institutes' => $recentInstitutes,
        ]);
    }

    /**
     * Institute-wise deep analytics & income report for Super Admin.
     */
    public function instituteReport(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'institute_id' => ['required', 'exists:institutes,id'],
            'billing_month' => ['nullable', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'year' => ['nullable', 'integer', 'min:2020', 'max:2100'],
        ]);

        $institute = Institute::findOrFail($validated['institute_id']);
        $billingMonth = $validated['billing_month'] ?? now()->format('Y-m');
        $year = isset($validated['year']) ? (int) $validated['year'] : null;

        return $this->success(
            $this->analytics->buildInstituteAnalytics($institute, $billingMonth, $year),
            'Institute analytics report generated.'
        );
    }

    private function resolveBillingMonth(Request $request): string
    {
        $month = (string) $request->input('billing_month', '');
        return preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month) ? $month : now()->format('Y-m');
    }
}
