import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    CheckCircle2,
    Clock,
    Receipt,
    Search,
    Undo2,
    Users,
    Wallet,
    History,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import {
    ApiEnvelope,
    ClassFeePayment,
    ClassFeeRosterResponse,
    FeePaymentMethod,
    PaymentCardType,
    SchoolClass,
    Student,
    StudentFeeHistoryResponse,
} from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { Combobox } from '@/components/ui/Combobox';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { useToast } from '@/components/ui/Toast';

type ViewMode = 'by_class' | 'by_student';
type StatusFilter = 'all' | 'paid' | 'unpaid';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getCurrentYearMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatBillingMonthLabel(ym: string): string {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    return `${MONTH_SHORT[m - 1]} ${y}`;
}

function formatMethodLabel(method: FeePaymentMethod): string {
    const map: Record<FeePaymentMethod, string> = {
        cash: 'Cash',
        bank_transfer: 'Bank Transfer',
        card: 'Card',
        online: 'Online',
        free_card: 'Free Card',
    };
    return map[method] || method;
}

interface MarkPaidTarget {
    school_class_id: number;
    school_class_name: string;
    student_id: number;
    student_name: string;
    student_code: string | null;
    billing_month: string;
    payment_type: PaymentCardType;
    expected_amount: string;
    currency: string;
}

export const ClassFeesPage: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const toast = useToast();

    const [mode, setMode] = useState<ViewMode>('by_class');

    // Lookups
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [allStudents, setAllStudents] = useState<Student[]>([]);

    // By Class state
    const [selectedClassId, setSelectedClassId] = useState<string | number>('');
    const [billingMonth, setBillingMonth] = useState<string>(getCurrentYearMonth());
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [cardFilter, setCardFilter] = useState<string>('');
    const [search, setSearch] = useState('');
    const [roster, setRoster] = useState<ClassFeeRosterResponse | null>(null);
    const [rosterLoading, setRosterLoading] = useState(false);

    // By Student state
    const [selectedStudentId, setSelectedStudentId] = useState<string | number>('');
    const [historyYear, setHistoryYear] = useState<number>(new Date().getFullYear());
    const [studentHistory, setStudentHistory] = useState<StudentFeeHistoryResponse | null>(null);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Mark Paid Modal state
    const [markTarget, setMarkTarget] = useState<MarkPaidTarget | null>(null);
    const [markAmount, setMarkAmount] = useState('');
    const [markMethod, setMarkMethod] = useState<FeePaymentMethod>('cash');
    const [markNotes, setMarkNotes] = useState('');
    const [submittingMark, setSubmittingMark] = useState(false);

    // Load Classes & Students lookups
    useEffect(() => {
        Promise.all([
            api.get<ApiEnvelope<SchoolClass[]>>('/admin/classes'),
            api.get<ApiEnvelope<Student[]>>('/admin/students'),
        ]).then(([clsRes, stuRes]) => {
            const clsList = clsRes.data.data;
            const stuList = stuRes.data.data;
            setClasses(clsList);
            setAllStudents(stuList);

            const paramStudentId = searchParams.get('studentId');
            if (paramStudentId) {
                setSelectedStudentId(Number(paramStudentId));
                setMode('by_student');
                setSearchParams({}, { replace: true });
            } else if (clsList.length > 0 && !selectedClassId) {
                setSelectedClassId(clsList[0].id);
            }
        });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Fetch Class Fee Roster
    const fetchRoster = useCallback(async () => {
        if (!selectedClassId) {
            setRoster(null);
            return;
        }
        setRosterLoading(true);
        try {
            const res = await api.get<ApiEnvelope<ClassFeeRosterResponse>>('/admin/class-fees/roster', {
                params: {
                    school_class_id: selectedClassId,
                    billing_month: billingMonth,
                    status: statusFilter,
                    payment_type: cardFilter || undefined,
                    search: search || undefined,
                },
            });
            setRoster(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load class fee roster.'));
        } finally {
            setRosterLoading(false);
        }
    }, [selectedClassId, billingMonth, statusFilter, cardFilter, search, toast]);

    useEffect(() => {
        if (mode !== 'by_class') return;
        const t = setTimeout(fetchRoster, 180);
        return () => clearTimeout(t);
    }, [mode, fetchRoster]);

    // Fetch Student Payment History
    const fetchStudentHistory = useCallback(async () => {
        if (!selectedStudentId) {
            setStudentHistory(null);
            return;
        }
        setHistoryLoading(true);
        try {
            const res = await api.get<ApiEnvelope<StudentFeeHistoryResponse>>(
                `/admin/class-fees/student/${selectedStudentId}`,
                { params: { year: historyYear } }
            );
            setStudentHistory(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load student payment history.'));
        } finally {
            setHistoryLoading(false);
        }
    }, [selectedStudentId, historyYear, toast]);

    useEffect(() => {
        if (mode !== 'by_student') return;
        fetchStudentHistory();
    }, [mode, fetchStudentHistory]);

    const openMarkPaidModal = (target: MarkPaidTarget) => {
        setMarkTarget(target);
        setMarkAmount(target.payment_type === 'free_card' ? '0.00' : target.expected_amount);
        setMarkMethod(target.payment_type === 'free_card' ? 'free_card' : 'cash');
        setMarkNotes('');
    };

    const handleMarkPaidSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!markTarget) return;
        setSubmittingMark(true);
        try {
            await api.post('/admin/class-fees/mark-paid', {
                school_class_id: markTarget.school_class_id,
                student_id: markTarget.student_id,
                billing_month: markTarget.billing_month,
                amount: markTarget.payment_type === 'free_card' ? 0 : Number(markAmount),
                payment_method: markTarget.payment_type === 'free_card' ? 'free_card' : markMethod,
                notes: markNotes.trim() || null,
            });
            toast.success(
                `Marked ${markTarget.student_name} as Paid for ${formatBillingMonthLabel(markTarget.billing_month)}.`
            );
            setMarkTarget(null);
            if (mode === 'by_class') {
                fetchRoster();
            } else {
                fetchStudentHistory();
            }
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSubmittingMark(false);
        }
    };

    const handleRevertPayment = async (payment: ClassFeePayment, studentName?: string) => {
        if (
            !confirm(
                `Revert payment ${payment.receipt_no || ''} for ${studentName || 'this student'} (${formatBillingMonthLabel(payment.billing_month)}) back to Unpaid?`
            )
        ) {
            return;
        }
        try {
            await api.delete(`/admin/class-fees/${payment.id}`);
            toast.success('Payment reverted to unpaid.');
            if (mode === 'by_class') {
                fetchRoster();
            } else {
                fetchStudentHistory();
            }
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const openStudentHistoryTab = (studentId: number) => {
        setSelectedStudentId(studentId);
        setMode('by_student');
    };

    const paidPercentage =
        roster && roster.summary.total_students > 0
            ? Math.round((roster.summary.paid_count / roster.summary.total_students) * 100)
            : 0;

    return (
        <div className="space-y-6">
            {/* Page Header + Mode Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">Class Fees</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Mark monthly class fee payments, filter paid vs. unpaid students per class, and inspect each student&apos;s full payment history.
                    </p>
                </div>

                <div className="inline-flex bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-xs self-start">
                    <button
                        type="button"
                        onClick={() => setMode('by_class')}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            mode === 'by_class'
                                ? 'bg-dark-forest text-white shadow-xs'
                                : 'text-dark-muted hover:text-dark-forest'
                        }`}
                    >
                        <Receipt className="w-4 h-4" />
                        <span>By Class (Mark Fees)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('by_student')}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            mode === 'by_student'
                                ? 'bg-dark-forest text-white shadow-xs'
                                : 'text-dark-muted hover:text-dark-forest'
                        }`}
                    >
                        <History className="w-4 h-4" />
                        <span>Student Payment History</span>
                    </button>
                </div>
            </div>

            {/* ================================================================= */}
            {/* MODE 1: BY CLASS (MARK FEES + PAID / UNPAID FILTER)               */}
            {/* ================================================================= */}
            {mode === 'by_class' && (
                <div className="space-y-6">
                    {/* Class & Month Selector */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                        <div className="lg:col-span-7">
                            <label className="block text-xs font-bold uppercase tracking-wider text-dark-forest mb-1.5">
                                Select Class
                            </label>
                            <Combobox
                                options={classes.map((c) => ({
                                    value: c.id,
                                    label: c.name,
                                    sublabel: c.payment_type
                                        ? `Full: ${c.payment_type.currency} ${Number(c.payment_type.full_card_amount).toLocaleString()} · Half: ${c.payment_type.currency} ${Number(c.payment_type.half_card_amount).toLocaleString()}`
                                        : 'Payment types not configured yet',
                                }))}
                                value={selectedClassId}
                                onChange={(val) => setSelectedClassId(val)}
                                placeholder="Search & select a class..."
                                searchPlaceholder="Type class name..."
                            />
                        </div>

                        <div className="lg:col-span-5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-dark-forest mb-1.5">
                                Billing Month
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setBillingMonth((m) => shiftMonth(m, -1))}
                                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-dark-forest cursor-pointer"
                                    title="Previous Month"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <input
                                    type="month"
                                    value={billingMonth}
                                    onChange={(e) => e.target.value && setBillingMonth(e.target.value)}
                                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-dark-forest focus:outline-none focus:border-brand-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setBillingMonth((m) => shiftMonth(m, 1))}
                                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-dark-forest cursor-pointer"
                                    title="Next Month"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {!selectedClassId ? (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                            Select a class above to view enrolled students and mark fee payments.
                        </div>
                    ) : (
                        <>
                            {/* Warning if Payment Types aren't configured for this class yet */}
                            {roster && !roster.school_class.payment_type && (
                                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2.5 font-medium">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>
                                        Fee amounts haven&apos;t been configured in <strong>Payment Types</strong> for{' '}
                                        <strong>{roster.school_class.name}</strong> yet. You can still enter a custom amount when marking paid, or configure Full/Half Card fees under Payment Types.
                                    </span>
                                </div>
                            )}

                            {/* KPI Summary Strip */}
                            {roster && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <StatCard
                                        label="Enrolled Students"
                                        value={roster.summary.total_students}
                                        subtext={formatBillingMonthLabel(roster.billing_month)}
                                        icon={<Users className="w-5 h-5" />}
                                        accent="forest"
                                    />
                                    <StatCard
                                        label="Paid Students"
                                        value={roster.summary.paid_count}
                                        subtext={`${paidPercentage}% collection rate`}
                                        icon={<CheckCircle2 className="w-5 h-5" />}
                                        accent="brand"
                                    />
                                    <StatCard
                                        label="Unpaid Students"
                                        value={roster.summary.unpaid_count}
                                        subtext={`Pending: ${roster.summary.currency} ${Number(roster.summary.total_pending).toLocaleString()}`}
                                        icon={<Clock className="w-5 h-5" />}
                                        accent="amber"
                                    />
                                    <StatCard
                                        label="Total Collected"
                                        value={`${roster.summary.currency} ${Number(roster.summary.total_collected).toLocaleString()}`}
                                        subtext={`Expected: ${roster.summary.currency} ${Number(roster.summary.total_expected).toLocaleString()}`}
                                        icon={<Wallet className="w-5 h-5" />}
                                        accent="blue"
                                    />
                                </div>
                            )}

                            {/* Paid / Unpaid Filter Pills + Card Filter + Search */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter('all')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                            statusFilter === 'all'
                                                ? 'bg-dark-forest text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        All ({roster?.summary.total_students ?? 0})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter('paid')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                            statusFilter === 'paid'
                                                ? 'bg-brand-500 text-white shadow-xs'
                                                : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                                        }`}
                                    >
                                        Paid ({roster?.summary.paid_count ?? 0})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter('unpaid')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                            statusFilter === 'unpaid'
                                                ? 'bg-amber-500 text-white shadow-xs'
                                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                        }`}
                                    >
                                        Unpaid ({roster?.summary.unpaid_count ?? 0})
                                    </button>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-2.5 flex-1 max-w-xl">
                                    <div className="relative flex-1">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                        <input
                                            type="text"
                                            placeholder="Search student name, code, contact..."
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                        />
                                    </div>
                                    <select
                                        value={cardFilter}
                                        onChange={(e) => setCardFilter(e.target.value)}
                                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                                    >
                                        <option value="">All Card Types</option>
                                        <option value="full_card">Full Card</option>
                                        <option value="half_card">Half Card</option>
                                        <option value="free_card">Free Card</option>
                                    </select>
                                </div>
                            </div>

                            {/* Roster Table */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-sm">
                                        <thead>
                                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                                <th className="px-5 py-3.5">Student</th>
                                                <th className="px-5 py-3.5">Card Type</th>
                                                <th className="px-5 py-3.5">Fee Amount</th>
                                                <th className="px-5 py-3.5">Status ({formatBillingMonthLabel(billingMonth)})</th>
                                                <th className="px-5 py-3.5">Payment Details</th>
                                                <th className="px-5 py-3.5 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {rosterLoading ? (
                                                <tr>
                                                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                                                        Loading class fee roster...
                                                    </td>
                                                </tr>
                                            ) : !roster || roster.students.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                                                        {statusFilter === 'paid'
                                                            ? 'No students have paid yet for this month.'
                                                            : statusFilter === 'unpaid'
                                                            ? 'All enrolled students have paid for this month!'
                                                            : 'No students enrolled in this class matching your filters.'}
                                                    </td>
                                                </tr>
                                            ) : (
                                                roster.students.map((row) => (
                                                    <tr key={row.enrollment_id} className="hover:bg-slate-50/60">
                                                        <td className="px-5 py-3.5">
                                                            <div className="flex items-center gap-3">
                                                                {row.student.avatar_url ? (
                                                                    <img
                                                                        src={row.student.avatar_url}
                                                                        alt={row.student.full_name}
                                                                        className="w-9 h-9 rounded-xl object-cover object-top border border-slate-200 shrink-0"
                                                                    />
                                                                ) : (
                                                                    <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center border border-brand-100 shrink-0">
                                                                        {row.student.full_name
                                                                            .split(/\s+/)
                                                                            .slice(0, 2)
                                                                            .map((p) => p[0])
                                                                            .join('')
                                                                            .toUpperCase()}
                                                                    </div>
                                                                )}
                                                                <div>
                                                                    <div className="font-bold text-dark-forest">
                                                                        {row.student.full_name}
                                                                    </div>
                                                                    <div className="text-xs text-slate-400">
                                                                        {row.student.student_code} · {row.student.contact_no}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-3.5">
                                                            <PaymentTypeBadge type={row.payment_type} />
                                                        </td>
                                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">
                                                            {row.currency}{' '}
                                                            {Number(
                                                                row.is_paid && row.payment
                                                                    ? row.payment.amount
                                                                    : row.expected_amount
                                                            ).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                        </td>
                                                        <td className="px-5 py-3.5">
                                                            {row.is_paid ? (
                                                                <Badge variant="emerald">
                                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                                    Paid
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="amber">
                                                                    <Clock className="w-3.5 h-3.5" />
                                                                    Unpaid
                                                                </Badge>
                                                            )}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                            {row.is_paid && row.payment ? (
                                                                <div>
                                                                    <div className="font-mono font-semibold text-dark-forest">
                                                                        {row.payment.receipt_no} ·{' '}
                                                                        {formatMethodLabel(row.payment.payment_method)}
                                                                    </div>
                                                                    <div className="text-[11px] text-slate-400">
                                                                        {new Date(row.payment.paid_at).toLocaleDateString()}{' '}
                                                                        {row.payment.recorder
                                                                            ? `by ${row.payment.recorder.name}`
                                                                            : ''}
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <span className="text-slate-400">—</span>
                                                            )}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-right">
                                                            <div className="inline-flex items-center gap-2">
                                                                {!row.is_paid ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            openMarkPaidModal({
                                                                                school_class_id: roster.school_class.id,
                                                                                school_class_name:
                                                                                    roster.school_class.name,
                                                                                student_id: row.student_id,
                                                                                student_name: row.student.full_name,
                                                                                student_code: row.student.student_code,
                                                                                billing_month: roster.billing_month,
                                                                                payment_type: row.payment_type,
                                                                                expected_amount: row.expected_amount,
                                                                                currency: row.currency,
                                                                            })
                                                                        }
                                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                                                                    >
                                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                                        <span>Mark Paid</span>
                                                                    </button>
                                                                ) : (
                                                                    row.payment && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleRevertPayment(
                                                                                    row.payment!,
                                                                                    row.student.full_name
                                                                                )
                                                                            }
                                                                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer transition-colors"
                                                                            title="Revert to Unpaid"
                                                                        >
                                                                            <Undo2 className="w-3.5 h-3.5" />
                                                                            <span>Undo</span>
                                                                        </button>
                                                                    )
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openStudentHistoryTab(row.student_id)}
                                                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-dark-forest text-xs font-semibold cursor-pointer transition-colors"
                                                                    title="View Student Payment History"
                                                                >
                                                                    <History className="w-3.5 h-3.5 text-brand-600" />
                                                                    <span>History</span>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* ================================================================= */}
            {/* MODE 2: STUDENT PAYMENT HISTORY                                   */}
            {/* ================================================================= */}
            {mode === 'by_student' && (
                <div className="space-y-6">
                    {/* Student & Year Selector */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                        <div className="lg:col-span-8">
                            <label className="block text-xs font-bold uppercase tracking-wider text-dark-forest mb-1.5">
                                Select Student
                            </label>
                            <Combobox
                                options={allStudents.map((s) => ({
                                    value: s.id,
                                    label: s.full_name,
                                    sublabel: `${s.student_code || ''} · ${s.email} · ${s.contact_no}`,
                                }))}
                                value={selectedStudentId}
                                onChange={(val) => setSelectedStudentId(val)}
                                placeholder="Search student by name, student number, or email..."
                                searchPlaceholder="Type student name or code..."
                            />
                        </div>
                        <div className="lg:col-span-4">
                            <label className="block text-xs font-bold uppercase tracking-wider text-dark-forest mb-1.5">
                                Calendar Year
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setHistoryYear((y) => y - 1)}
                                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-dark-forest cursor-pointer"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <div className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 font-bold text-sm text-dark-forest bg-slate-50/50">
                                    {historyYear}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setHistoryYear((y) => y + 1)}
                                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-dark-forest cursor-pointer"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {!selectedStudentId ? (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                            Search and select a student above to inspect their monthly payment status and full transaction history.
                        </div>
                    ) : historyLoading || !studentHistory ? (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                            Loading student payment history...
                        </div>
                    ) : (
                        <>
                            {/* Student Summary Header */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                                <div className="flex items-center gap-4">
                                    {studentHistory.student.avatar_url ? (
                                        <img
                                            src={studentHistory.student.avatar_url}
                                            alt={studentHistory.student.full_name}
                                            className="w-16 h-16 rounded-2xl object-cover object-top border border-slate-200 shrink-0"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-700 font-bold text-xl flex items-center justify-center border border-brand-100 shrink-0">
                                            {studentHistory.student.full_name
                                                .split(/\s+/)
                                                .slice(0, 2)
                                                .map((p) => p[0])
                                                .join('')
                                                .toUpperCase()}
                                        </div>
                                    )}
                                    <div>
                                        <div className="flex items-center gap-2.5 flex-wrap">
                                            <h2 className="font-serif text-xl font-bold text-dark-forest">
                                                {studentHistory.student.full_name}
                                            </h2>
                                            {studentHistory.student.student_code && (
                                                <Badge variant="forest">{studentHistory.student.student_code}</Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-dark-muted mt-1">
                                            {studentHistory.student.email} · {studentHistory.student.contact_no}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    <div className="px-4 py-3 rounded-2xl bg-surface-mint border border-brand-100">
                                        <div className="text-[10px] font-bold uppercase text-brand-800">
                                            Total Paid (All Time)
                                        </div>
                                        <div className="text-lg font-extrabold text-dark-forest">
                                            {studentHistory.summary.currency}{' '}
                                            {Number(studentHistory.summary.total_amount_paid).toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                            })}
                                        </div>
                                    </div>
                                    <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] font-bold uppercase text-dark-muted">
                                            Payments Recorded
                                        </div>
                                        <div className="text-lg font-extrabold text-dark-forest">
                                            {studentHistory.summary.total_payments_count}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 12-Month Per-Class Payment Matrix */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-bold text-dark-forest">
                                    {historyYear} Monthly Payment Status by Enrolled Class
                                    <span className="text-xs font-normal text-dark-muted ml-2">
                                        (Click any Unpaid month to mark Paid)
                                    </span>
                                </h3>

                                {studentHistory.class_schedules.length === 0 ? (
                                    <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-400">
                                        This student is not enrolled in any classes yet.
                                    </div>
                                ) : (
                                    studentHistory.class_schedules.map((sched) => (
                                        <div
                                            key={sched.enrollment_id}
                                            className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <div className="font-bold text-dark-forest">
                                                        {sched.school_class.name}
                                                    </div>
                                                    <div className="text-xs text-dark-muted mt-0.5 flex items-center gap-2 flex-wrap">
                                                        <PaymentTypeBadge type={sched.payment_type} />
                                                        <span>
                                                            Monthly Fee:{' '}
                                                            <strong>
                                                                {sched.currency}{' '}
                                                                {Number(sched.monthly_fee).toLocaleString(undefined, {
                                                                    minimumFractionDigits: 2,
                                                                })}
                                                            </strong>
                                                        </span>
                                                    </div>
                                                </div>
                                                <Badge variant="emerald">
                                                    {sched.paid_months_in_year} / 12 months paid in {historyYear}
                                                </Badge>
                                            </div>

                                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
                                                {sched.months.map((cell) =>
                                                    cell.is_paid && cell.payment ? (
                                                        <div
                                                            key={cell.billing_month}
                                                            title={`Paid on ${new Date(cell.payment.paid_at).toLocaleDateString()} (${cell.payment.receipt_no})`}
                                                            className="p-2.5 rounded-xl bg-brand-50 border border-brand-200 text-center flex flex-col items-center justify-center"
                                                        >
                                                            <span className="text-xs font-bold text-brand-800">
                                                                {MONTH_SHORT[cell.month - 1]}
                                                            </span>
                                                            <CheckCircle2 className="w-4 h-4 text-brand-600 mt-1" />
                                                            <span className="text-[10px] font-semibold text-brand-700 mt-0.5">
                                                                Paid
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            key={cell.billing_month}
                                                            type="button"
                                                            onClick={() =>
                                                                openMarkPaidModal({
                                                                    school_class_id: sched.school_class.id,
                                                                    school_class_name: sched.school_class.name,
                                                                    student_id: studentHistory.student.id,
                                                                    student_name: studentHistory.student.full_name,
                                                                    student_code: studentHistory.student.student_code,
                                                                    billing_month: cell.billing_month,
                                                                    payment_type: sched.payment_type,
                                                                    expected_amount: sched.monthly_fee,
                                                                    currency: sched.currency,
                                                                })
                                                            }
                                                            className="p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-center flex flex-col items-center justify-center transition-colors cursor-pointer group"
                                                        >
                                                            <span className="text-xs font-bold text-slate-600 group-hover:text-amber-800">
                                                                {MONTH_SHORT[cell.month - 1]}
                                                            </span>
                                                            <Clock className="w-4 h-4 text-slate-300 group-hover:text-amber-500 mt-1" />
                                                            <span className="text-[10px] font-medium text-slate-400 group-hover:text-amber-700 mt-0.5">
                                                                Unpaid
                                                            </span>
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Full Payment Transactions Table */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100">
                                    <h3 className="font-bold text-sm text-dark-forest">
                                        Complete Payment Transactions Log
                                    </h3>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-sm">
                                        <thead>
                                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                                <th className="px-5 py-3">Receipt No</th>
                                                <th className="px-5 py-3">Month</th>
                                                <th className="px-5 py-3">Class</th>
                                                <th className="px-5 py-3">Card</th>
                                                <th className="px-5 py-3">Amount</th>
                                                <th className="px-5 py-3">Method &amp; Paid Date</th>
                                                <th className="px-5 py-3">Recorded By</th>
                                                <th className="px-5 py-3 text-right">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {studentHistory.payments.length === 0 ? (
                                                <tr>
                                                    <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                                                        No payments recorded for this student yet.
                                                    </td>
                                                </tr>
                                            ) : (
                                                studentHistory.payments.map((p) => (
                                                    <tr key={p.id} className="hover:bg-slate-50/60">
                                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-dark-forest">
                                                            {p.receipt_no || '—'}
                                                        </td>
                                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">
                                                            {formatBillingMonthLabel(p.billing_month)}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-dark-forest">
                                                            {p.school_class?.name || '—'}
                                                        </td>
                                                        <td className="px-5 py-3.5">
                                                            <PaymentTypeBadge type={p.payment_type} />
                                                        </td>
                                                        <td className="px-5 py-3.5 font-bold text-brand-700">
                                                            {p.currency}{' '}
                                                            {Number(p.amount).toLocaleString(undefined, {
                                                                minimumFractionDigits: 2,
                                                            })}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                            <div className="font-semibold text-dark-forest">
                                                                {formatMethodLabel(p.payment_method)}
                                                            </div>
                                                            <div className="text-slate-400">
                                                                {new Date(p.paid_at).toLocaleString()}
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                            {p.recorder?.name || '—'}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleRevertPayment(
                                                                        p,
                                                                        studentHistory.student.full_name
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                                                            >
                                                                <Undo2 className="w-3.5 h-3.5" />
                                                                <span>Undo</span>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Mark Fee Paid Confirmation Modal */}
            <Modal
                open={!!markTarget}
                onClose={() => setMarkTarget(null)}
                title="Mark Class Fee as Paid"
                subtitle={
                    markTarget
                        ? `${markTarget.student_name} (${markTarget.student_code || ''}) · ${formatBillingMonthLabel(markTarget.billing_month)}`
                        : undefined
                }
                size="md"
            >
                {markTarget && (
                    <form onSubmit={handleMarkPaidSubmit} className="space-y-4">
                        <div className="p-4 rounded-2xl bg-surface-mint/70 border border-brand-200/80 space-y-1.5 text-xs">
                            <div className="font-bold text-dark-forest text-sm">{markTarget.school_class_name}</div>
                            <div className="flex items-center gap-2 text-dark-muted">
                                <span>Billing Month: <strong>{formatBillingMonthLabel(markTarget.billing_month)}</strong></span>
                                <span>·</span>
                                <PaymentTypeBadge type={markTarget.payment_type} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">
                                    Amount ({markTarget.currency}) *
                                </label>
                                <input
                                    type="number"
                                    required
                                    min={0}
                                    step="0.01"
                                    readOnly={markTarget.payment_type === 'free_card'}
                                    value={markAmount}
                                    onChange={(e) => setMarkAmount(e.target.value)}
                                    className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-brand-500 ${
                                        markTarget.payment_type === 'free_card' ? 'bg-slate-50 text-slate-500' : ''
                                    }`}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">
                                    Payment Method *
                                </label>
                                {markTarget.payment_type === 'free_card' ? (
                                    <input
                                        type="text"
                                        readOnly
                                        value="Free Card (No Charge)"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500"
                                    />
                                ) : (
                                    <select
                                        value={markMethod}
                                        onChange={(e) => setMarkMethod(e.target.value as FeePaymentMethod)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-500"
                                    >
                                        <option value="cash">Cash</option>
                                        <option value="bank_transfer">Bank Transfer</option>
                                        <option value="card">Card</option>
                                        <option value="online">Online</option>
                                    </select>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">
                                Notes <span className="text-slate-400 font-normal">(Optional)</span>
                            </label>
                            <textarea
                                rows={2}
                                placeholder="e.g. Receipt handed to parent, bank ref #1234..."
                                value={markNotes}
                                onChange={(e) => setMarkNotes(e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => setMarkTarget(null)}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submittingMark}
                                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{submittingMark ? 'Recording...' : 'Confirm & Mark Paid'}</span>
                            </button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};
