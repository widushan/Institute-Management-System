import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    School,
    CheckCircle2,
    Clock,
    Wallet,
    IdCard,
    ArrowRight,
    User,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, ClassFeePayment, PaymentCardType, SchoolClass, Student } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';

interface StudentEnrolledClassRow {
    enrollment_id: number;
    school_class: SchoolClass & {
        teacher?: { id: number; title: string; full_name: string; contact_no?: string; email?: string };
    };
    payment_type: PaymentCardType;
    monthly_fee: string;
    currency: string;
    enrolled_at: string | null;
    is_paid_for_month: boolean;
    month_payment: ClassFeePayment | null;
}

interface StudentDashboardData {
    student: Student;
    billing_month: string;
    stats: {
        enrolled_classes_count: number;
        paid_this_month: number;
        unpaid_this_month: number;
        pending_this_month: string;
        total_payments_count: number;
        total_paid_all_time: string;
        currency: string;
    };
    enrolled_classes: StudentEnrolledClassRow[];
    recent_payments: ClassFeePayment[];
}

export const StudentDashboard: React.FC = () => {
    const [data, setData] = useState<StudentDashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<ApiEnvelope<StudentDashboardData>>('/student/dashboard')
            .then((res) => setData(res.data.data))
            .finally(() => setLoading(false));
    }, []);

    if (loading || !data) {
        return <div className="py-16 text-center text-sm text-dark-muted">Loading student dashboard...</div>;
    }

    const { student, billing_month, stats, enrolled_classes, recent_payments } = data;

    return (
        <div className="space-y-8">
            {/* Student Welcome Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                    {student.avatar_url ? (
                        <img
                            src={student.avatar_url}
                            alt={student.full_name}
                            className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-brand-200 shrink-0"
                        />
                    ) : (
                        <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-700 font-bold text-xl flex items-center justify-center border border-brand-100 shrink-0">
                            {student.full_name.slice(0, 2).toUpperCase()}
                        </div>
                    )}
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="font-serif text-2xl font-bold text-dark-forest">
                                Welcome, {student.full_name}
                            </h1>
                            {student.student_code && <Badge variant="forest">{student.student_code}</Badge>}
                        </div>
                        <p className="text-xs text-dark-muted mt-1">
                            {student.institute?.name} · View your enrolled classes, delivering teachers, and monthly fee payment status.
                        </p>
                    </div>
                </div>
                <Link
                    to="/student/id-card"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-md shadow-brand-500/20 self-start sm:self-auto"
                >
                    <IdCard className="w-4 h-4" />
                    <span>View My ID Card</span>
                </Link>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard
                    label="Enrolled Classes"
                    value={stats.enrolled_classes_count}
                    subtext="Active enrollments"
                    icon={<School className="w-5 h-5" />}
                    accent="forest"
                />
                <StatCard
                    label={`Paid (${billing_month})`}
                    value={stats.paid_this_month}
                    subtext={`of ${stats.enrolled_classes_count} classes`}
                    icon={<CheckCircle2 className="w-5 h-5" />}
                    accent="brand"
                />
                <StatCard
                    label={`Unpaid (${billing_month})`}
                    value={stats.unpaid_this_month}
                    subtext={`Pending: ${stats.currency} ${Number(stats.pending_this_month).toLocaleString()}`}
                    icon={<Clock className="w-5 h-5" />}
                    accent="amber"
                />
                <StatCard
                    label="Total Fees Paid"
                    value={`${stats.currency} ${Number(stats.total_paid_all_time).toLocaleString()}`}
                    subtext={`${stats.total_payments_count} receipts recorded`}
                    icon={<Wallet className="w-5 h-5" />}
                    accent="blue"
                />
            </div>

            {/* Enrolled Classes & Current Month Payment Status */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-bold text-sm text-dark-forest">
                        My Enrolled Classes &amp; Fee Status ({billing_month})
                    </h2>
                    <Link
                        to="/student/classes"
                        className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1"
                    >
                        View all <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Class Name</th>
                                <th className="px-5 py-3.5">Delivering Teacher</th>
                                <th className="px-5 py-3.5">Card Type</th>
                                <th className="px-5 py-3.5">Monthly Fee</th>
                                <th className="px-5 py-3.5">Fee Status ({billing_month})</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {enrolled_classes.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                                        You are not enrolled in any classes yet.
                                    </td>
                                </tr>
                            ) : (
                                enrolled_classes.map((item) => (
                                    <tr key={item.enrollment_id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{item.school_class.name}</div>
                                            <div className="text-xs text-slate-400">
                                                {item.school_class.grade?.name} · {item.school_class.subject?.name}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2 text-dark-forest font-medium">
                                                <User className="w-4 h-4 text-brand-600 shrink-0" />
                                                <span>
                                                    {item.school_class.teacher
                                                        ? `${item.school_class.teacher.title}. ${item.school_class.teacher.full_name}`
                                                        : '—'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <PaymentTypeBadge type={item.payment_type} />
                                        </td>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">
                                            {item.currency} {Number(item.monthly_fee).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {item.is_paid_for_month ? (
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="emerald">
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                        Paid
                                                    </Badge>
                                                    {item.month_payment?.receipt_no && (
                                                        <span className="text-[11px] font-mono text-slate-400">
                                                            {item.month_payment.receipt_no}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <Badge variant="amber">
                                                    <Clock className="w-3.5 h-3.5" />
                                                    Unpaid
                                                </Badge>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Recent Fee Payment Receipts */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-bold text-sm text-dark-forest">Recent Fee Payment Receipts</h2>
                    <Link
                        to="/student/payments"
                        className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1"
                    >
                        Full Payment History <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="divide-y divide-slate-100">
                    {recent_payments.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                            No fee payments recorded yet.
                        </div>
                    ) : (
                        recent_payments.map((p) => (
                            <div key={p.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                                <div>
                                    <div className="font-semibold text-sm text-dark-forest">
                                        {p.school_class?.name}
                                    </div>
                                    <div className="text-xs text-dark-muted">
                                        Month: <strong>{p.billing_month}</strong> · Receipt:{' '}
                                        <span className="font-mono">{p.receipt_no}</span> ·{' '}
                                        {new Date(p.paid_at).toLocaleDateString()}
                                    </div>
                                </div>
                                <Badge variant="emerald">
                                    {p.currency} {Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </Badge>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
