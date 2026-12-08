<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\ClassPaymentType;
use App\Models\Grade;
use App\Models\Student;
use App\Models\Subject;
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
        $institute = $request->user()->institute;
        $billingMonth = $this->resolveBillingMonth($request);
        $year = $request->integer('year') ?: null;

        $report = $this->analytics->buildInstituteAnalytics($institute, $billingMonth, $year);

        $extraCounts = [
            'admins' => User::where('institute_id', $institute->id)->where('role', User::ROLE_ADMIN)->count(),
            'admin_assistants' => User::where('institute_id', $institute->id)->where('role', User::ROLE_ADMIN_ASSISTANT)->count(),
            'subjects' => Subject::where('institute_id', $institute->id)->count(),
            'grades' => Grade::where('institute_id', $institute->id)->count(),
            'payment_types_configured' => ClassPaymentType::where('institute_id', $institute->id)->count(),
        ];

        $recentStudents = Student::where('institute_id', $institute->id)
            ->with(['enrollments.schoolClass:id,name'])
            ->latest()
            ->limit(5)
            ->get();

        return $this->success([
            ...$report,
            'extra_counts' => $extraCounts,
            'recent_students' => $recentStudents,
        ]);
    }

    public function incomeReport(Request $request): JsonResponse
    {
        $institute = $request->user()->institute;
        $billingMonth = $this->resolveBillingMonth($request);
        $year = $request->integer('year') ?: null;

        return $this->success(
            $this->analytics->buildInstituteAnalytics($institute, $billingMonth, $year),
            'Academy income & student report generated.'
        );
    }

    private function resolveBillingMonth(Request $request): string
    {
        $month = (string) $request->input('billing_month', '');
        return preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month) ? $month : now()->format('Y-m');
    }
}
