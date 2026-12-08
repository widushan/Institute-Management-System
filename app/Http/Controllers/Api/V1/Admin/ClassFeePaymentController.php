<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\ClassFeePayment;
use App\Models\ClassPaymentType;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentClassEnrollment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClassFeePaymentController extends Controller
{
    use ApiResponse;

    /**
     * Get the fee payment roster for a specific class & billing month (YYYY-MM),
     * with filtering for Paid / Unpaid / All students, Card Type, and Search.
     */
    public function roster(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $validated = $request->validate([
            'school_class_id' => [
                'required',
                Rule::exists('school_classes', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'billing_month' => ['nullable', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'status' => ['nullable', 'in:all,paid,unpaid'],
            'payment_type' => ['nullable', 'in:full_card,half_card,free_card'],
            'search' => ['nullable', 'string', 'max:150'],
        ]);

        $billingMonth = $validated['billing_month'] ?? now()->format('Y-m');
        $statusFilter = $validated['status'] ?? 'all';
        $cardFilter = $validated['payment_type'] ?? null;
        $search = isset($validated['search']) ? strtolower(trim($validated['search'])) : '';

        $schoolClass = SchoolClass::where('institute_id', $instituteId)
            ->with(['teacher:id,title,full_name', 'grade:id,name', 'subject:id,name', 'paymentType'])
            ->findOrFail($validated['school_class_id']);

        $enrollments = StudentClassEnrollment::where('institute_id', $instituteId)
            ->where('school_class_id', $schoolClass->id)
            ->with(['student:id,institute_id,student_code,avatar_path,full_name,nic_no,contact_no,email'])
            ->get();

        $paymentsByStudent = ClassFeePayment::where('institute_id', $instituteId)
            ->where('school_class_id', $schoolClass->id)
            ->where('billing_month', $billingMonth)
            ->with('recorder:id,name,role')
            ->get()
            ->keyBy('student_id');

        $paymentTypeConfig = $schoolClass->paymentType;
        $currency = $paymentTypeConfig?->currency ?? 'LKR';

        $totalStudents = 0;
        $paidCount = 0;
        $unpaidCount = 0;
        $totalExpected = 0.0;
        $totalCollected = 0.0;
        $totalPending = 0.0;

        $rows = [];

        foreach ($enrollments as $enrollment) {
            $student = $enrollment->student;
            if (! $student) {
                continue;
            }

            $expectedAmount = $this->resolveExpectedAmount($paymentTypeConfig, $enrollment->payment_type);
            $payment = $paymentsByStudent->get($student->id);
            $isPaid = $payment !== null;

            $totalStudents++;
            $totalExpected += $expectedAmount;

            if ($isPaid) {
                $paidCount++;
                $totalCollected += (float) $payment->amount;
            } else {
                $unpaidCount++;
                $totalPending += $expectedAmount;
            }

            // Apply status filter (all / paid / unpaid)
            if ($statusFilter === 'paid' && ! $isPaid) {
                continue;
            }
            if ($statusFilter === 'unpaid' && $isPaid) {
                continue;
            }

            // Apply card type filter
            if ($cardFilter && $enrollment->payment_type !== $cardFilter) {
                continue;
            }

            // Apply search filter
            if ($search !== '') {
                $haystack = strtolower(
                    ($student->full_name ?? '') . ' ' .
                    ($student->student_code ?? '') . ' ' .
                    ($student->email ?? '') . ' ' .
                    ($student->contact_no ?? '') . ' ' .
                    ($student->nic_no ?? '')
                );
                if (! str_contains($haystack, $search)) {
                    continue;
                }
            }

            $rows[] = [
                'enrollment_id' => $enrollment->id,
                'student_id' => $student->id,
                'student' => $student,
                'payment_type' => $enrollment->payment_type,
                'expected_amount' => number_format($expectedAmount, 2, '.', ''),
                'currency' => $currency,
                'is_paid' => $isPaid,
                'payment' => $payment,
            ];
        }

        // Sort alphabetically by student name
        usort($rows, fn ($a, $b) => strcmp($a['student']->full_name, $b['student']->full_name));

        return $this->success([
            'school_class' => $schoolClass,
            'billing_month' => $billingMonth,
            'summary' => [
                'total_students' => $totalStudents,
                'paid_count' => $paidCount,
                'unpaid_count' => $unpaidCount,
                'total_expected' => number_format($totalExpected, 2, '.', ''),
                'total_collected' => number_format($totalCollected, 2, '.', ''),
                'total_pending' => number_format($totalPending, 2, '.', ''),
                'currency' => $currency,
            ],
            'students' => $rows,
        ], 'Class fee roster retrieved.');
    }

    /**
     * Mark a student's class fee as Paid for a given class & billing month.
     */
    public function markPaid(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $validated = $request->validate([
            'school_class_id' => [
                'required',
                Rule::exists('school_classes', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'student_id' => [
                'required',
                Rule::exists('students', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'billing_month' => ['required', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', Rule::in(ClassFeePayment::METHODS)],
            'paid_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $enrollment = StudentClassEnrollment::where('institute_id', $instituteId)
            ->where('school_class_id', $validated['school_class_id'])
            ->where('student_id', $validated['student_id'])
            ->first();

        if (! $enrollment) {
            return $this->error('This student is not enrolled in the selected class.', 422);
        }

        $existing = ClassFeePayment::where('school_class_id', $validated['school_class_id'])
            ->where('student_id', $validated['student_id'])
            ->where('billing_month', $validated['billing_month'])
            ->first();

        if ($existing) {
            return $this->error('Fee payment is already marked as paid for this student and month.', 422);
        }

        $paymentTypeConfig = ClassPaymentType::where('institute_id', $instituteId)
            ->where('school_class_id', $validated['school_class_id'])
            ->first();

        $currency = $paymentTypeConfig?->currency ?? 'LKR';
        $expectedAmount = $this->resolveExpectedAmount($paymentTypeConfig, $enrollment->payment_type);

        // Free card is always 0.00
        $amount = $enrollment->payment_type === 'free_card'
            ? 0.00
            : (isset($validated['amount']) ? (float) $validated['amount'] : $expectedAmount);

        $method = $enrollment->payment_type === 'free_card'
            ? 'free_card'
            : ($validated['payment_method'] ?? 'cash');

        $receiptNo = $this->generateReceiptNo($instituteId, $validated['billing_month']);

        $payment = ClassFeePayment::create([
            'institute_id' => $instituteId,
            'school_class_id' => $validated['school_class_id'],
            'student_id' => $validated['student_id'],
            'enrollment_id' => $enrollment->id,
            'billing_month' => $validated['billing_month'],
            'payment_type' => $enrollment->payment_type,
            'amount' => $amount,
            'currency' => $currency,
            'payment_method' => $method,
            'receipt_no' => $receiptNo,
            'paid_at' => $validated['paid_at'] ?? now(),
            'notes' => $validated['notes'] ?? null,
            'recorded_by' => $request->user()->id,
        ]);

        return $this->created(
            $payment->load(['student:id,full_name,student_code', 'schoolClass:id,name', 'recorder:id,name,role']),
            'Class fee marked as paid successfully.'
        );
    }

    /**
     * Unmark / revert a class fee payment.
     */
    public function destroy(Request $request, ClassFeePayment $classFeePayment): JsonResponse
    {
        if ($classFeePayment->institute_id !== $request->user()->institute_id) {
            return $this->error('Payment record not found in your institute.', 404);
        }

        $classFeePayment->delete();

        return $this->success(null, 'Payment record reverted to unpaid.');
    }

    /**
     * Get a complete payment history and 12-month matrix for a specific student across their enrolled classes.
     */
    public function studentHistory(Request $request, Student $student): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        if ($student->institute_id !== $instituteId) {
            return $this->error('Student not found in your institute.', 404);
        }

        $year = (int) $request->input('year', now()->year);
        if ($year < 2020 || $year > 2100) {
            $year = (int) now()->year;
        }

        $student->load([
            'enrollments.schoolClass:id,name,grade_id,subject_id,teacher_id',
            'enrollments.schoolClass.grade:id,name',
            'enrollments.schoolClass.subject:id,name',
            'enrollments.schoolClass.teacher:id,title,full_name',
            'enrollments.schoolClass.paymentType',
        ]);

        $allPayments = ClassFeePayment::where('institute_id', $instituteId)
            ->where('student_id', $student->id)
            ->with(['schoolClass:id,name', 'recorder:id,name,role'])
            ->orderByDesc('billing_month')
            ->orderByDesc('paid_at')
            ->get();

        // Build per-class 12-month payment status matrix for the selected year
        $yearPrefix = $year . '-';
        $paymentsMap = [];
        foreach ($allPayments as $p) {
            if (str_starts_with($p->billing_month, $yearPrefix)) {
                $paymentsMap[$p->school_class_id . ':' . $p->billing_month] = $p;
            }
        }

        $classSchedules = [];
        foreach ($student->enrollments as $enrollment) {
            $cls = $enrollment->schoolClass;
            if (! $cls) {
                continue;
            }

            $monthlyFee = $this->resolveExpectedAmount($cls->paymentType, $enrollment->payment_type);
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
                'enrollment_id' => $enrollment->id,
                'school_class' => $cls,
                'payment_type' => $enrollment->payment_type,
                'monthly_fee' => number_format($monthlyFee, 2, '.', ''),
                'currency' => $currency,
                'paid_months_in_year' => $paidMonthsInYear,
                'months' => $months,
            ];
        }

        $totalPaidAmount = (float) $allPayments->sum('amount');

        return $this->success([
            'student' => $student,
            'year' => $year,
            'summary' => [
                'enrolled_classes_count' => count($classSchedules),
                'total_payments_count' => $allPayments->count(),
                'total_amount_paid' => number_format($totalPaidAmount, 2, '.', ''),
                'currency' => $allPayments->first()?->currency ?? 'LKR',
            ],
            'class_schedules' => $classSchedules,
            'payments' => $allPayments,
        ], 'Student payment history retrieved.');
    }

    private function resolveExpectedAmount(?ClassPaymentType $config, string $paymentType): float
    {
        if ($paymentType === 'free_card') {
            return 0.00;
        }
        if (! $config) {
            return 0.00;
        }
        return $paymentType === 'half_card'
            ? (float) $config->half_card_amount
            : (float) $config->full_card_amount;
    }

    private function generateReceiptNo(int $instituteId, string $billingMonth): string
    {
        $compactMonth = str_replace('-', '', $billingMonth);
        $count = ClassFeePayment::where('institute_id', $instituteId)
            ->where('billing_month', $billingMonth)
            ->count() + 1;

        do {
            $receipt = sprintf('RCP-%s-%04d', $compactMonth, $count);
            $count++;
        } while (ClassFeePayment::where('institute_id', $instituteId)->where('receipt_no', $receipt)->exists());

        return $receipt;
    }
}
