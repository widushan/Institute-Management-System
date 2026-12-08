<?php

namespace App\Services;

use App\Models\ClassFeePayment;
use App\Models\ClassPaymentType;
use App\Models\Institute;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentClassEnrollment;
use App\Models\Teacher;
use Carbon\Carbon;

class AnalyticsReportService
{
    private const MONTH_LABELS = [
        1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr',
        5 => 'May', 6 => 'Jun', 7 => 'Jul', 8 => 'Aug',
        9 => 'Sep', 10 => 'Oct', 11 => 'Nov', 12 => 'Dec',
    ];

    /**
     * Build complete Academy / Institute analytics & income report for a given billing month & year.
     * Used by both Admin/Admin-Assistant and Super Admin (institute-wise).
     */
    public function buildInstituteAnalytics(Institute $institute, string $billingMonth, ?int $year = null): array
    {
        $anchor = Carbon::createFromFormat('Y-m', $billingMonth)->startOfMonth();
        $previousMonth = $anchor->copy()->subMonth()->format('Y-m');
        $reportYear = $year ?: (int) $anchor->format('Y');
        $currentSystemMonth = now()->format('Y-m');

        $classes = SchoolClass::where('institute_id', $institute->id)
            ->with(['grade:id,name', 'subject:id,name', 'teacher:id,title,full_name,subject_id', 'paymentType'])
            ->orderBy('name')
            ->get();

        $teachers = Teacher::where('institute_id', $institute->id)
            ->with(['subject:id,name'])
            ->orderBy('full_name')
            ->get();

        $totalStudentsCount = Student::where('institute_id', $institute->id)->count();

        $enrollments = StudentClassEnrollment::where('institute_id', $institute->id)->get();
        $enrollmentsByClass = $enrollments->groupBy('school_class_id');

        $allPayments = ClassFeePayment::where('institute_id', $institute->id)->get();
        $paymentsByClass = $allPayments->groupBy('school_class_id');

        $currency = $classes->first(fn ($c) => $c->paymentType)?->paymentType?->currency
            ?? $allPayments->first()?->currency
            ?? 'LKR';

        // Overall Academy Card Counts
        $academyFullCards = $enrollments->where('payment_type', 'full_card')->count();
        $academyHalfCards = $enrollments->where('payment_type', 'half_card')->count();
        $academyFreeCards = $enrollments->where('payment_type', 'free_card')->count();

        // Overall Academy Income Metrics
        $selectedMonthPayments = $allPayments->where('billing_month', $billingMonth);
        $previousMonthPayments = $allPayments->where('billing_month', $previousMonth);
        $pastMonthsPayments = $allPayments->filter(fn ($p) => $p->billing_month < $billingMonth);

        $selectedMonthIncome = (float) $selectedMonthPayments->sum('amount');
        $previousMonthIncome = (float) $previousMonthPayments->sum('amount');
        $pastMonthsTotalIncome = (float) $pastMonthsPayments->sum('amount');
        $allTimeIncome = (float) $allPayments->sum('amount');

        // Build Class-Wise Analytics (Students + Full/Half/Free Cards + Income)
        $classWise = [];
        $totalExpectedSelectedMonth = 0.0;
        $totalPendingSelectedMonth = 0.0;
        $totalPaidEnrollmentsSelectedMonth = 0;
        $totalUnpaidEnrollmentsSelectedMonth = 0;

        foreach ($classes as $cls) {
            $clsEnrollments = $enrollmentsByClass->get($cls->id, collect());
            $clsPayments = $paymentsByClass->get($cls->id, collect());
            $clsSelectedPayments = $clsPayments->where('billing_month', $billingMonth);
            $clsPreviousPayments = $clsPayments->where('billing_month', $previousMonth);
            $clsPastPayments = $clsPayments->filter(fn ($p) => $p->billing_month < $billingMonth);

            $fullCount = $clsEnrollments->where('payment_type', 'full_card')->count();
            $halfCount = $clsEnrollments->where('payment_type', 'half_card')->count();
            $freeCount = $clsEnrollments->where('payment_type', 'free_card')->count();
            $totalEnrolled = $clsEnrollments->count();

            $paidStudentIds = $clsSelectedPayments->pluck('student_id')->flip();
            $paidCount = 0;
            $unpaidCount = 0;
            $expected = 0.0;
            $pending = 0.0;

            foreach ($clsEnrollments as $en) {
                $exp = $this->resolveExpectedAmount($cls->paymentType, $en->payment_type);
                $expected += $exp;
                if ($paidStudentIds->has($en->student_id)) {
                    $paidCount++;
                } else {
                    $unpaidCount++;
                    $pending += $exp;
                }
            }

            $collectedSelected = (float) $clsSelectedPayments->sum('amount');
            $collectedPrev = (float) $clsPreviousPayments->sum('amount');
            $collectedPast = (float) $clsPastPayments->sum('amount');
            $collectedAllTime = (float) $clsPayments->sum('amount');

            $totalExpectedSelectedMonth += $expected;
            $totalPendingSelectedMonth += $pending;
            $totalPaidEnrollmentsSelectedMonth += $paidCount;
            $totalUnpaidEnrollmentsSelectedMonth += $unpaidCount;

            $classWise[] = [
                'class_id' => $cls->id,
                'class_name' => $cls->name,
                'grade_name' => $cls->grade?->name ?? '—',
                'subject_name' => $cls->subject?->name ?? '—',
                'teacher_id' => $cls->teacher_id,
                'teacher_name' => $cls->teacher ? $cls->teacher->display_name : '—',
                'total_students' => $totalEnrolled,
                'full_card_count' => $fullCount,
                'half_card_count' => $halfCount,
                'free_card_count' => $freeCount,
                'paid_count' => $paidCount,
                'unpaid_count' => $unpaidCount,
                'collection_rate' => $totalEnrolled > 0 ? (int) round(($paidCount / $totalEnrolled) * 100) : 0,
                'selected_month_expected' => $this->fmt($expected),
                'selected_month_income' => $this->fmt($collectedSelected),
                'selected_month_pending' => $this->fmt($pending),
                'previous_month_income' => $this->fmt($collectedPrev),
                'past_months_income' => $this->fmt($collectedPast),
                'all_time_income' => $this->fmt($collectedAllTime),
                'currency' => $cls->paymentType?->currency ?? $currency,
            ];
        }

        // Build Teacher-Wise Income & Student Breakdown
        $classesByTeacher = $classes->groupBy('teacher_id');
        $teacherWise = [];

        foreach ($teachers as $teacher) {
            $tClasses = $classesByTeacher->get($teacher->id, collect());
            $tClassIds = $tClasses->pluck('id')->all();
            $tEnrollments = $enrollments->whereIn('school_class_id', $tClassIds);
            $tPayments = $allPayments->whereIn('school_class_id', $tClassIds);

            $tSelectedPayments = $tPayments->where('billing_month', $billingMonth);
            $tPrevPayments = $tPayments->where('billing_month', $previousMonth);
            $tPastPayments = $tPayments->filter(fn ($p) => $p->billing_month < $billingMonth);

            $tSelectedIncome = (float) $tSelectedPayments->sum('amount');
            $tPrevIncome = (float) $tPrevPayments->sum('amount');
            $tPastIncome = (float) $tPastPayments->sum('amount');
            $tAllTimeIncome = (float) $tPayments->sum('amount');

            $tPaidCount = $tSelectedPayments->count();
            $tTotalEnrollments = $tEnrollments->count();

            $teacherWise[] = [
                'teacher_id' => $teacher->id,
                'teacher_name' => $teacher->display_name,
                'subject_name' => $teacher->subject?->name ?? '—',
                'class_count' => $tClasses->count(),
                'unique_students' => $tEnrollments->pluck('student_id')->unique()->count(),
                'total_enrollments' => $tTotalEnrollments,
                'full_card_count' => $tEnrollments->where('payment_type', 'full_card')->count(),
                'half_card_count' => $tEnrollments->where('payment_type', 'half_card')->count(),
                'free_card_count' => $tEnrollments->where('payment_type', 'free_card')->count(),
                'paid_count' => $tPaidCount,
                'unpaid_count' => max(0, $tTotalEnrollments - $tPaidCount),
                'selected_month_income' => $this->fmt($tSelectedIncome),
                'previous_month_income' => $this->fmt($tPrevIncome),
                'past_months_income' => $this->fmt($tPastIncome),
                'all_time_income' => $this->fmt($tAllTimeIncome),
                'currency' => $currency,
            ];
        }

        // Build Monthly-Wise Breakdown for the selected calendar year (Jan..Dec)
        $monthlyBreakdown = $this->buildYearMonthlyBreakdown($allPayments, $reportYear, $billingMonth, $currentSystemMonth, $currency);

        return [
            'institute' => [
                'id' => $institute->id,
                'name' => $institute->name,
                'category' => $institute->category,
                'district' => $institute->district,
                'logo_url' => $institute->logo_url,
                'status' => $institute->status,
            ],
            'billing_month' => $billingMonth,
            'previous_month' => $previousMonth,
            'year' => $reportYear,
            'currency' => $currency,
            'summary' => [
                'class_count' => $classes->count(),
                'teacher_count' => $teachers->count(),
                'student_count' => $totalStudentsCount,
                'total_enrollments' => $enrollments->count(),
                'full_card_count' => $academyFullCards,
                'half_card_count' => $academyHalfCards,
                'free_card_count' => $academyFreeCards,
                'selected_month_paid_count' => $totalPaidEnrollmentsSelectedMonth,
                'selected_month_unpaid_count' => $totalUnpaidEnrollmentsSelectedMonth,
                'selected_month_expected' => $this->fmt($totalExpectedSelectedMonth),
                'selected_month_income' => $this->fmt($selectedMonthIncome),
                'selected_month_pending' => $this->fmt($totalPendingSelectedMonth),
                'previous_month_income' => $this->fmt($previousMonthIncome),
                'past_months_total_income' => $this->fmt($pastMonthsTotalIncome),
                'all_time_income' => $this->fmt($allTimeIncome),
                'income_change_percent' => $previousMonthIncome > 0
                    ? round((($selectedMonthIncome - $previousMonthIncome) / $previousMonthIncome) * 100, 1)
                    : ($selectedMonthIncome > 0 ? 100.0 : 0.0),
            ],
            'class_wise' => $classWise,
            'teacher_wise' => $teacherWise,
            'monthly_breakdown' => $monthlyBreakdown,
        ];
    }

    /**
     * Build complete Teacher-scoped analytics & income reports (Full Income + Class-Wise Income).
     */
    public function buildTeacherAnalytics(Teacher $teacher, string $billingMonth, ?int $year = null): array
    {
        $anchor = Carbon::createFromFormat('Y-m', $billingMonth)->startOfMonth();
        $previousMonth = $anchor->copy()->subMonth()->format('Y-m');
        $reportYear = $year ?: (int) $anchor->format('Y');
        $currentSystemMonth = now()->format('Y-m');

        $teacher->load(['institute:id,name,category,district,logo_path', 'subject:id,name']);

        $classes = SchoolClass::where('institute_id', $teacher->institute_id)
            ->where('teacher_id', $teacher->id)
            ->with(['grade:id,name', 'subject:id,name', 'paymentType'])
            ->orderBy('name')
            ->get();

        $classIds = $classes->pluck('id')->all();

        $enrollments = StudentClassEnrollment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $classIds)
            ->get();
        $enrollmentsByClass = $enrollments->groupBy('school_class_id');

        $allPayments = ClassFeePayment::where('institute_id', $teacher->institute_id)
            ->whereIn('school_class_id', $classIds)
            ->get();
        $paymentsByClass = $allPayments->groupBy('school_class_id');

        $currency = $classes->first(fn ($c) => $c->paymentType)?->paymentType?->currency
            ?? $allPayments->first()?->currency
            ?? 'LKR';

        $uniqueStudentsCount = $enrollments->pluck('student_id')->unique()->count();
        $fullCardCount = $enrollments->where('payment_type', 'full_card')->count();
        $halfCardCount = $enrollments->where('payment_type', 'half_card')->count();
        $freeCardCount = $enrollments->where('payment_type', 'free_card')->count();

        $selectedMonthIncome = (float) $allPayments->where('billing_month', $billingMonth)->sum('amount');
        $previousMonthIncome = (float) $allPayments->where('billing_month', $previousMonth)->sum('amount');
        $pastMonthsTotalIncome = (float) $allPayments->filter(fn ($p) => $p->billing_month < $billingMonth)->sum('amount');
        $allTimeIncome = (float) $allPayments->sum('amount');

        $classWise = [];
        $totalExpectedSelected = 0.0;
        $totalPendingSelected = 0.0;
        $totalPaidSelected = 0;
        $totalUnpaidSelected = 0;

        foreach ($classes as $cls) {
            $clsEnrollments = $enrollmentsByClass->get($cls->id, collect());
            $clsPayments = $paymentsByClass->get($cls->id, collect());
            $clsSelectedPayments = $clsPayments->where('billing_month', $billingMonth);
            $clsPrevPayments = $clsPayments->where('billing_month', $previousMonth);
            $clsPastPayments = $clsPayments->filter(fn ($p) => $p->billing_month < $billingMonth);

            $totalEnrolled = $clsEnrollments->count();
            $paidStudentIds = $clsSelectedPayments->pluck('student_id')->flip();
            $paidCount = 0;
            $unpaidCount = 0;
            $expected = 0.0;
            $pending = 0.0;

            foreach ($clsEnrollments as $en) {
                $exp = $this->resolveExpectedAmount($cls->paymentType, $en->payment_type);
                $expected += $exp;
                if ($paidStudentIds->has($en->student_id)) {
                    $paidCount++;
                } else {
                    $unpaidCount++;
                    $pending += $exp;
                }
            }

            $collectedSelected = (float) $clsSelectedPayments->sum('amount');
            $collectedPrev = (float) $clsPrevPayments->sum('amount');
            $collectedPast = (float) $clsPastPayments->sum('amount');
            $collectedAllTime = (float) $clsPayments->sum('amount');

            $totalExpectedSelected += $expected;
            $totalPendingSelected += $pending;
            $totalPaidSelected += $paidCount;
            $totalUnpaidSelected += $unpaidCount;

            $classWise[] = [
                'class_id' => $cls->id,
                'class_name' => $cls->name,
                'grade_name' => $cls->grade?->name ?? '—',
                'subject_name' => $cls->subject?->name ?? '—',
                'total_students' => $totalEnrolled,
                'full_card_count' => $clsEnrollments->where('payment_type', 'full_card')->count(),
                'half_card_count' => $clsEnrollments->where('payment_type', 'half_card')->count(),
                'free_card_count' => $clsEnrollments->where('payment_type', 'free_card')->count(),
                'paid_count' => $paidCount,
                'unpaid_count' => $unpaidCount,
                'collection_rate' => $totalEnrolled > 0 ? (int) round(($paidCount / $totalEnrolled) * 100) : 0,
                'selected_month_expected' => $this->fmt($expected),
                'selected_month_income' => $this->fmt($collectedSelected),
                'selected_month_pending' => $this->fmt($pending),
                'previous_month_income' => $this->fmt($collectedPrev),
                'past_months_income' => $this->fmt($collectedPast),
                'all_time_income' => $this->fmt($collectedAllTime),
                'currency' => $cls->paymentType?->currency ?? $currency,
                'monthly_breakdown' => $this->buildYearMonthlyBreakdown(
                    $clsPayments,
                    $reportYear,
                    $billingMonth,
                    $currentSystemMonth,
                    $cls->paymentType?->currency ?? $currency
                ),
            ];
        }

        $monthlyBreakdown = $this->buildYearMonthlyBreakdown($allPayments, $reportYear, $billingMonth, $currentSystemMonth, $currency);

        return [
            'teacher' => $teacher,
            'institute' => $teacher->institute ? [
                'id' => $teacher->institute->id,
                'name' => $teacher->institute->name,
                'logo_url' => $teacher->institute->logo_url,
            ] : null,
            'billing_month' => $billingMonth,
            'previous_month' => $previousMonth,
            'year' => $reportYear,
            'currency' => $currency,
            'summary' => [
                'class_count' => $classes->count(),
                'student_count' => $uniqueStudentsCount,
                'total_enrollments' => $enrollments->count(),
                'full_card_count' => $fullCardCount,
                'half_card_count' => $halfCardCount,
                'free_card_count' => $freeCardCount,
                'selected_month_paid_count' => $totalPaidSelected,
                'selected_month_unpaid_count' => $totalUnpaidSelected,
                'selected_month_expected' => $this->fmt($totalExpectedSelected),
                'selected_month_income' => $this->fmt($selectedMonthIncome),
                'selected_month_pending' => $this->fmt($totalPendingSelected),
                'previous_month_income' => $this->fmt($previousMonthIncome),
                'past_months_total_income' => $this->fmt($pastMonthsTotalIncome),
                'all_time_income' => $this->fmt($allTimeIncome),
                'income_change_percent' => $previousMonthIncome > 0
                    ? round((($selectedMonthIncome - $previousMonthIncome) / $previousMonthIncome) * 100, 1)
                    : ($selectedMonthIncome > 0 ? 100.0 : 0.0),
            ],
            'class_wise' => $classWise,
            'monthly_breakdown' => $monthlyBreakdown,
        ];
    }

    /**
     * Build Super Admin platform-wide financial & academy summary across all institutes.
     */
    public function buildPlatformIncomeSummary(string $billingMonth): array
    {
        $anchor = Carbon::createFromFormat('Y-m', $billingMonth)->startOfMonth();
        $previousMonth = $anchor->copy()->subMonth()->format('Y-m');

        $institutes = Institute::withCount([
            'admins',
            'adminAssistants',
            'teachers',
            'schoolClasses',
            'students',
        ])->orderBy('name')->get();

        $allPayments = ClassFeePayment::all();
        $allEnrollments = StudentClassEnrollment::all();

        $paymentsByInst = $allPayments->groupBy('institute_id');
        $enrollmentsByInst = $allEnrollments->groupBy('institute_id');

        $platformSelectedIncome = (float) $allPayments->where('billing_month', $billingMonth)->sum('amount');
        $platformPrevIncome = (float) $allPayments->where('billing_month', $previousMonth)->sum('amount');
        $platformAllTimeIncome = (float) $allPayments->sum('amount');
        $currency = $allPayments->first()?->currency ?? 'LKR';

        $instituteLeaderboard = $institutes->map(function (Institute $inst) use ($paymentsByInst, $enrollmentsByInst, $billingMonth, $previousMonth, $currency) {
            $instPay = $paymentsByInst->get($inst->id, collect());
            $instEn = $enrollmentsByInst->get($inst->id, collect());
            $selInc = (float) $instPay->where('billing_month', $billingMonth)->sum('amount');
            $prevInc = (float) $instPay->where('billing_month', $previousMonth)->sum('amount');
            $allInc = (float) $instPay->sum('amount');

            return [
                'id' => $inst->id,
                'name' => $inst->name,
                'district' => $inst->district,
                'logo_url' => $inst->logo_url,
                'status' => $inst->status,
                'class_count' => $inst->school_classes_count,
                'teacher_count' => $inst->teachers_count,
                'student_count' => $inst->students_count,
                'full_card_count' => $instEn->where('payment_type', 'full_card')->count(),
                'half_card_count' => $instEn->where('payment_type', 'half_card')->count(),
                'free_card_count' => $instEn->where('payment_type', 'free_card')->count(),
                'selected_month_income' => $this->fmt($selInc),
                'previous_month_income' => $this->fmt($prevInc),
                'all_time_income' => $this->fmt($allInc),
                'currency' => $instPay->first()?->currency ?? $currency,
            ];
        })->values()->all();

        return [
            'billing_month' => $billingMonth,
            'previous_month' => $previousMonth,
            'currency' => $currency,
            'platform_selected_month_income' => $this->fmt($platformSelectedIncome),
            'platform_previous_month_income' => $this->fmt($platformPrevIncome),
            'platform_all_time_income' => $this->fmt($platformAllTimeIncome),
            'institute_leaderboard' => $instituteLeaderboard,
        ];
    }

    private function buildYearMonthlyBreakdown($payments, int $year, string $selectedMonth, string $currentSystemMonth, string $currency): array
    {
        $yearPrefix = $year . '-';
        $grouped = $payments->filter(fn ($p) => str_starts_with($p->billing_month, $yearPrefix))->groupBy('billing_month');

        $rows = [];
        for ($m = 1; $m <= 12; $m++) {
            $ym = sprintf('%04d-%02d', $year, $m);
            $group = $grouped->get($ym, collect());
            $rows[] = [
                'month' => $m,
                'billing_month' => $ym,
                'label' => self::MONTH_LABELS[$m] . ' ' . $year,
                'short_label' => self::MONTH_LABELS[$m],
                'paid_count' => $group->count(),
                'income' => $this->fmt((float) $group->sum('amount')),
                'currency' => $currency,
                'is_selected' => $ym === $selectedMonth,
                'is_current_month' => $ym === $currentSystemMonth,
                'is_past_month' => $ym < $currentSystemMonth,
            ];
        }

        return $rows;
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

    private function fmt(float $amount): string
    {
        return number_format($amount, 2, '.', '');
    }
}
