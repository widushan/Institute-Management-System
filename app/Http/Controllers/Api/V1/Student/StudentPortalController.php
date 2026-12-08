<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\ClassFeePayment;
use App\Models\ClassPaymentType;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentPortalController extends Controller
{
    use ApiResponse;

    /**
     * Student dashboard: enrolled classes with delivering teachers & current month Paid/Unpaid status.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $student = $this->resolveStudent($request);
        if (! $student) {
            return $this->error('Student profile not found for this account.', 404);
        }

        $billingMonth = $this->resolveBillingMonth($request);

        $student->load([
            'institute:id,name,category,district,logo_path',
            'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id,is_active',
            'enrollments.schoolClass.grade:id,name',
            'enrollments.schoolClass.subject:id,name',
            'enrollments.schoolClass.teacher:id,title,full_name,contact_no,email',
            'enrollments.schoolClass.paymentType',
        ]);

        $monthPayments = ClassFeePayment::where('institute_id', $student->institute_id)
            ->where('student_id', $student->id)
            ->where('billing_month', $billingMonth)
            ->get()
            ->keyBy('school_class_id');

        $allPayments = ClassFeePayment::where('institute_id', $student->institute_id)
            ->where('student_id', $student->id)
            ->with('schoolClass:id,name')
            ->orderByDesc('billing_month')
            ->orderByDesc('paid_at')
            ->get();

        $paidThisMonth = 0;
        $unpaidThisMonth = 0;
        $pendingThisMonth = 0.0;
        $currency = 'LKR';

        $enrolledClasses = [];
        foreach ($student->enrollments as $en) {
            $cls = $en->schoolClass;
            if (! $cls) {
                continue;
            }
            $monthlyFee = $this->resolveExpectedAmount($cls->paymentType, $en->payment_type);
            $clsCurrency = $cls->paymentType?->currency ?? 'LKR';
            $currency = $clsCurrency;

            $payment = $monthPayments->get($cls->id);
            $isPaid = $payment !== null;

            if ($isPaid) {
                $paidThisMonth++;
            } else {
                $unpaidThisMonth++;
                $pendingThisMonth += $monthlyFee;
            }

            $enrolledClasses[] = [
                'enrollment_id' => $en->id,
                'school_class' => $cls,
                'payment_type' => $en->payment_type,
                'monthly_fee' => number_format($monthlyFee, 2, '.', ''),
                'currency' => $clsCurrency,
                'enrolled_at' => $en->enrolled_at?->toISOString(),
                'is_paid_for_month' => $isPaid,
                'month_payment' => $payment,
            ];
        }

        return $this->success([
            'student' => $student,
            'billing_month' => $billingMonth,
            'stats' => [
                'enrolled_classes_count' => count($enrolledClasses),
                'paid_this_month' => $paidThisMonth,
                'unpaid_this_month' => $unpaidThisMonth,
                'pending_this_month' => number_format($pendingThisMonth, 2, '.', ''),
                'total_payments_count' => $allPayments->count(),
                'total_paid_all_time' => number_format((float) $allPayments->sum('amount'), 2, '.', ''),
                'currency' => $currency,
            ],
            'enrolled_classes' => $enrolledClasses,
            'recent_payments' => $allPayments->take(5)->values(),
        ]);
    }

    /**
     * List all classes this student is enrolled in with teacher & monthly fee status.
     */
    public function classes(Request $request): JsonResponse
    {
        $student = $this->resolveStudent($request);
        if (! $student) {
            return $this->error('Student profile not found for this account.', 404);
        }

        $billingMonth = $this->resolveBillingMonth($request);

        $student->load([
            'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id,is_active',
            'enrollments.schoolClass.grade:id,name',
            'enrollments.schoolClass.subject:id,name',
            'enrollments.schoolClass.teacher:id,title,full_name,contact_no,email',
            'enrollments.schoolClass.paymentType',
        ]);

        $monthPayments = ClassFeePayment::where('institute_id', $student->institute_id)
            ->where('student_id', $student->id)
            ->where('billing_month', $billingMonth)
            ->get()
            ->keyBy('school_class_id');

        $enrolledClasses = [];
        foreach ($student->enrollments as $en) {
            $cls = $en->schoolClass;
            if (! $cls) {
                continue;
            }
            $monthlyFee = $this->resolveExpectedAmount($cls->paymentType, $en->payment_type);
            $payment = $monthPayments->get($cls->id);

            $enrolledClasses[] = [
                'enrollment_id' => $en->id,
                'school_class' => $cls,
                'payment_type' => $en->payment_type,
                'monthly_fee' => number_format($monthlyFee, 2, '.', ''),
                'currency' => $cls->paymentType?->currency ?? 'LKR',
                'enrolled_at' => $en->enrolled_at?->toISOString(),
                'is_paid_for_month' => $payment !== null,
                'month_payment' => $payment,
            ];
        }

        return $this->success([
            'billing_month' => $billingMonth,
            'classes' => $enrolledClasses,
        ], 'Enrolled classes retrieved.');
    }

    /**
     * Full 12-month fee payment tracker & receipts history for the logged-in student.
     */
    public function payments(Request $request): JsonResponse
    {
        $student = $this->resolveStudent($request);
        if (! $student) {
            return $this->error('Student profile not found for this account.', 404);
        }

        $year = (int) $request->input('year', now()->year);
        if ($year < 2020 || $year > 2100) {
            $year = (int) now()->year;
        }

        $student->load([
            'institute:id,name,category,district,logo_path',
            'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id',
            'enrollments.schoolClass.grade:id,name',
            'enrollments.schoolClass.subject:id,name',
            'enrollments.schoolClass.teacher:id,title,full_name',
            'enrollments.schoolClass.paymentType',
        ]);

        $allPayments = ClassFeePayment::where('institute_id', $student->institute_id)
            ->where('student_id', $student->id)
            ->with(['schoolClass:id,name'])
            ->orderByDesc('billing_month')
            ->orderByDesc('paid_at')
            ->get();

        $yearPrefix = $year . '-';
        $paymentsMap = [];
        foreach ($allPayments as $p) {
            if (str_starts_with($p->billing_month, $yearPrefix)) {
                $paymentsMap[$p->school_class_id . ':' . $p->billing_month] = $p;
            }
        }

        $classSchedules = [];
        foreach ($student->enrollments as $en) {
            $cls = $en->schoolClass;
            if (! $cls) {
                continue;
            }
            $monthlyFee = $this->resolveExpectedAmount($cls->paymentType, $en->payment_type);
            $currency = $cls->paymentType?->currency ?? 'LKR';

            $months = [];
            $paidMonthsInYear = 0;
            for ($m = 1; $m <= 12; $m++) {
                $ym = sprintf('%04d-%02d', $year, $m);
                $payment = $paymentsMap[$cls->id . ':' . $ym] ?? null;
                if ($payment) {
                    $paidMonthsInYear++;
                }
                $months[] = [
                    'month' => $m,
                    'billing_month' => $ym,
                    'is_paid' => $payment !== null,
                    'payment' => $payment,
                ];
            }

            $classSchedules[] = [
                'enrollment_id' => $en->id,
                'school_class' => $cls,
                'payment_type' => $en->payment_type,
                'monthly_fee' => number_format($monthlyFee, 2, '.', ''),
                'currency' => $currency,
                'paid_months_in_year' => $paidMonthsInYear,
                'months' => $months,
            ];
        }

        return $this->success([
            'student' => $student,
            'year' => $year,
            'summary' => [
                'enrolled_classes_count' => count($classSchedules),
                'total_payments_count' => $allPayments->count(),
                'total_amount_paid' => number_format((float) $allPayments->sum('amount'), 2, '.', ''),
                'currency' => $allPayments->first()?->currency ?? 'LKR',
            ],
            'class_schedules' => $classSchedules,
            'payments' => $allPayments,
        ], 'Student payment history retrieved.');
    }

    /**
     * Student's profile & digital ID card data.
     */
    public function profile(Request $request): JsonResponse
    {
        $student = $this->resolveStudent($request);
        if (! $student) {
            return $this->error('Student profile not found for this account.', 404);
        }

        $student->load([
            'institute:id,name,category,district,logo_path',
            'enrollments.schoolClass:id,name',
        ]);

        return $this->success($student, 'Student profile retrieved.');
    }

    private function resolveStudent(Request $request): ?Student
    {
        return Student::where('user_id', $request->user()->id)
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
