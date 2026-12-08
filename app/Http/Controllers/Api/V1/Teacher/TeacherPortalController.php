<?php

namespace App\Http\Controllers\Api\V1\Teacher;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\ClassFeePayment;
use App\Models\ClassPaymentType;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentClassEnrollment;
use App\Models\Teacher;
use App\Services\AnalyticsReportService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeacherPortalController extends Controller
{
    use ApiResponse;

    public function __construct(private AnalyticsReportService $analytics)
    {
    }

    /**
     * Teacher analytics dashboard: delivered classes, class-wise Full/Half/Free student counts,
     * teacher monthly full income & class-wise income (current month, past months, annual trend).
     */
    public function dashboard(Request $request): JsonResponse
    {
        $teacher = $this->resolveTeacher($request);
        if (! $teacher) {
            return $this->error('Teacher profile not found for this account.', 404);
        }

        $billingMonth = $this->resolveBillingMonth($request);
        $year = $request->integer('year') ?: null;

        $report = $this->analytics->buildTeacherAnalytics($teacher, $billingMonth, $year);

        return $this->success([
            ...$report,
            // Preserve backwards-compatible keys for existing mobile/API clients
            'stats' => [
                'total_classes' => $report['summary']['class_count'],
                'total_students' => $report['summary']['student_count'],
                'total_enrollments' => $report['summary']['total_enrollments'],
                'monthly_paid_count' => $report['summary']['selected_month_paid_count'],
                'monthly_unpaid_count' => $report['summary']['selected_month_unpaid_count'],
                'monthly_expected' => $report['summary']['selected_month_expected'],
                'monthly_collected' => $report['summary']['selected_month_income'],
                'monthly_pending' => $report['summary']['selected_month_pending'],
                'currency' => $report['currency'],
            ],
        ]);
    }

    /**
     * Dedicated Teacher Monthly Full Income & Class-Wise Income Report endpoint.
     */
    public function incomeReport(Request $request): JsonResponse
    {
        $teacher = $this->resolveTeacher($request);
        if (! $teacher) {
            return $this->error('Teacher profile not found for this account.', 404);
        }

        $billingMonth = $this->resolveBillingMonth($request);
        $year = $request->integer('year') ?: null;

        return $this->success(
            $this->analytics->buildTeacherAnalytics($teacher, $billingMonth, $year),
            'Teacher income report generated.'
        );
    }

    /**
     * List all classes delivered by the logged-in teacher with student & monthly fee summaries.
     */
    public function classes(Request $request): JsonResponse
    {
        $teacher = $this->resolveTeacher($request);
        if (! $teacher) {
            return $this->error('Teacher profile not found for this account.', 404);
        }

        $billingMonth = $this->resolveBillingMonth($request);

        $classes = SchoolClass::where('institute_id', $teacher->institute_id)
            ->where('teacher_id', $teacher->id)
            ->with(['grade:id,name', 'subject:id,name', 'paymentType'])
            ->withCount('enrollments')
            ->orderBy('name')
            ->get();

        $classIds = $classes->pluck('id')->all();
        $enrollmentsByClass = StudentClassEnrollment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $classIds)
            ->get()
            ->groupBy('school_class_id');

        $paymentsByClass = ClassFeePayment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $classIds)
            ->where('billing_month', $billingMonth)
            ->get()
            ->groupBy('school_class_id');

        $result = $classes->map(function (SchoolClass $cls) use ($enrollmentsByClass, $paymentsByClass) {
            $enList = $enrollmentsByClass->get($cls->id, collect());
            $payList = $paymentsByClass->get($cls->id, collect());
            $paidStudentIds = $payList->pluck('student_id')->flip();

            $paidCount = 0;
            $unpaidCount = 0;
            $pending = 0.0;
            foreach ($enList as $en) {
                if ($paidStudentIds->has($en->student_id)) {
                    $paidCount++;
                } else {
                    $unpaidCount++;
                    $pending += $this->resolveExpectedAmount($cls->paymentType, $en->payment_type);
                }
            }

            return [
                'id' => $cls->id,
                'name' => $cls->name,
                'is_active' => $cls->is_active,
                'grade' => $cls->grade,
                'subject' => $cls->subject,
                'payment_type' => $cls->paymentType,
                'enrollments_count' => $cls->enrollments_count,
                'paid_count' => $paidCount,
                'unpaid_count' => $unpaidCount,
                'collected_amount' => number_format((float) $payList->sum('amount'), 2, '.', ''),
                'pending_amount' => number_format($pending, 2, '.', ''),
                'currency' => $cls->paymentType?->currency ?? 'LKR',
            ];
        });

        return $this->success([
            'billing_month' => $billingMonth,
            'classes' => $result,
        ], 'Teacher classes retrieved.');
    }

    /**
     * Detailed roster & payment status for one specific class delivered by this teacher.
     */
    public function classDetail(Request $request, SchoolClass $schoolClass): JsonResponse
    {
        $teacher = $this->resolveTeacher($request);
        if (! $teacher) {
            return $this->error('Teacher profile not found for this account.', 404);
        }

        if ($schoolClass->institute_id !== $teacher->institute_id || $schoolClass->teacher_id !== $teacher->id) {
            return $this->error('You do not have access to this class.', 403);
        }

        $billingMonth = $this->resolveBillingMonth($request);
        $statusFilter = $request->input('status', 'all');
        $search = strtolower(trim((string) $request->input('search', '')));

        $schoolClass->load(['grade:id,name', 'subject:id,name', 'paymentType']);

        $enrollments = StudentClassEnrollment::where('institute_id', $teacher->institute_id)
            ->where('school_class_id', $schoolClass->id)
            ->with(['student:id,institute_id,student_code,avatar_path,full_name,contact_no,email'])
            ->get();

        $paymentsByStudent = ClassFeePayment::where('institute_id', $teacher->institute_id)
            ->where('school_class_id', $schoolClass->id)
            ->where('billing_month', $billingMonth)
            ->get()
            ->keyBy('student_id');

        $currency = $schoolClass->paymentType?->currency ?? 'LKR';
        $totalStudents = 0;
        $paidCount = 0;
        $unpaidCount = 0;
        $totalCollected = 0.0;
        $totalPending = 0.0;
        $rows = [];

        foreach ($enrollments as $en) {
            $student = $en->student;
            if (! $student) {
                continue;
            }

            $expected = $this->resolveExpectedAmount($schoolClass->paymentType, $en->payment_type);
            $payment = $paymentsByStudent->get($student->id);
            $isPaid = $payment !== null;

            $totalStudents++;
            if ($isPaid) {
                $paidCount++;
                $totalCollected += (float) $payment->amount;
            } else {
                $unpaidCount++;
                $totalPending += $expected;
            }

            if ($statusFilter === 'paid' && ! $isPaid) {
                continue;
            }
            if ($statusFilter === 'unpaid' && $isPaid) {
                continue;
            }
            if ($search !== '') {
                $haystack = strtolower(
                    ($student->full_name ?? '') . ' ' .
                    ($student->student_code ?? '') . ' ' .
                    ($student->email ?? '') . ' ' .
                    ($student->contact_no ?? '')
                );
                if (! str_contains($haystack, $search)) {
                    continue;
                }
            }

            $rows[] = [
                'enrollment_id' => $en->id,
                'student' => $student,
                'payment_type' => $en->payment_type,
                'expected_amount' => number_format($expected, 2, '.', ''),
                'currency' => $currency,
                'is_paid' => $isPaid,
                'payment' => $payment,
            ];
        }

        usort($rows, fn ($a, $b) => strcmp($a['student']->full_name, $b['student']->full_name));

        return $this->success([
            'school_class' => $schoolClass,
            'billing_month' => $billingMonth,
            'summary' => [
                'total_students' => $totalStudents,
                'paid_count' => $paidCount,
                'unpaid_count' => $unpaidCount,
                'total_collected' => number_format($totalCollected, 2, '.', ''),
                'total_pending' => number_format($totalPending, 2, '.', ''),
                'currency' => $currency,
            ],
            'students' => $rows,
        ]);
    }

    /**
     * List all students enrolled across this teacher's classes.
     */
    public function students(Request $request): JsonResponse
    {
        $teacher = $this->resolveTeacher($request);
        if (! $teacher) {
            return $this->error('Teacher profile not found for this account.', 404);
        }

        $classIds = SchoolClass::where('institute_id', $teacher->institute_id)
            ->where('teacher_id', $teacher->id)
            ->pluck('id')
            ->all();

        $filterClassId = $request->integer('school_class_id') ?: null;
        if ($filterClassId && ! in_array($filterClassId, $classIds, true)) {
            return $this->error('Selected class does not belong to you.', 403);
        }

        $targetClassIds = $filterClassId ? [$filterClassId] : $classIds;

        $studentIds = StudentClassEnrollment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $targetClassIds)
            ->pluck('student_id')
            ->unique()
            ->all();

        $query = Student::where('institute_id', $teacher->institute_id)
            ->whereIn('id', $studentIds)
            ->with([
                'enrollments' => fn ($q) => $q->whereIn('school_class_id', $classIds)->with('schoolClass:id,name'),
            ])
            ->orderBy('full_name');

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('student_code', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('contact_no', 'like', "%{$search}%");
            });
        }

        return $this->success($query->get(), 'Teacher students retrieved.');
    }

    /**
     * Payment analysis & receipts log across the teacher's classes for a given billing month.
     */
    public function payments(Request $request): JsonResponse
    {
        $teacher = $this->resolveTeacher($request);
        if (! $teacher) {
            return $this->error('Teacher profile not found for this account.', 404);
        }

        $billingMonth = $this->resolveBillingMonth($request);
        $classIds = SchoolClass::where('institute_id', $teacher->institute_id)
            ->where('teacher_id', $teacher->id)
            ->pluck('id')
            ->all();

        $filterClassId = $request->integer('school_class_id') ?: null;
        if ($filterClassId && ! in_array($filterClassId, $classIds, true)) {
            return $this->error('Selected class does not belong to you.', 403);
        }

        $targetClassIds = $filterClassId ? [$filterClassId] : $classIds;

        $payments = ClassFeePayment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $targetClassIds)
            ->where('billing_month', $billingMonth)
            ->with([
                'student:id,full_name,student_code,avatar_path,contact_no',
                'schoolClass:id,name',
            ])
            ->latest('paid_at')
            ->get();

        $totalEnrollments = StudentClassEnrollment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $targetClassIds)
            ->count();

        $currency = $payments->first()?->currency ?? 'LKR';

        return $this->success([
            'billing_month' => $billingMonth,
            'summary' => [
                'total_enrollments' => $totalEnrollments,
                'paid_count' => $payments->count(),
                'unpaid_count' => max(0, $totalEnrollments - $payments->count()),
                'total_collected' => number_format((float) $payments->sum('amount'), 2, '.', ''),
                'currency' => $currency,
            ],
            'payments' => $payments,
        ], 'Teacher payment analytics retrieved.');
    }

    private function resolveTeacher(Request $request): ?Teacher
    {
        return Teacher::where('user_id', $request->user()->id)
            ->where('institute_id', $request->user()->institute_id)
            ->first();
    }

    private function resolveBillingMonth(Request $request): string
    {
        $month = (string) $request->input('billing_month', '');
        if (preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
            return $month;
        }
        return now()->format('Y-m');
    }

    private function resolveExpectedAmount(?ClassPaymentType $config, string $paymentType): float
    {
        if ($paymentType === 'free_card' || ! $config) {
            return 0.00;
        }
        return $paymentType === 'half_card'
            ? (float) $config->half_card_amount
            : (float) $config->full_card_amount;
    }
}
