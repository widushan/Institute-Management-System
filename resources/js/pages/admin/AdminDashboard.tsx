import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    School,
    Users,
    GraduationCap,
    Wallet,
    TrendingUp,
    FileBarChart2,
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Download,
    Printer,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, InstituteAnalyticsReport, Student } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { downloadInstituteReportCsv, printInstituteReport } from '@/lib/reportExport';

interface AdminDashboardPayload extends InstituteAnalyticsReport {
    extra_counts: {
        admins: number;
        admin_assistants: number;
        subjects: number;
        grades: number;
        payment_types_configured: number;
    };
    recent_students: Student[];
}

function getCurrentYM(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shiftYM(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const AdminDashboard: React.FC = () => {
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [data, setData] = useState<AdminDashboardPayload | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<AdminDashboardPayload>>('/admin/dashboard', {
                params: { billing_month: billingMonth },
            });
            setData(res.data.data);
        } finally {
            setLoading(false);
        }
    }, [billingMonth]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    if (loading || !data) {
        return <div className="py-16 text-center text-sm text-dark-muted">Loading academy analytics...</div>;
    }

    const { institute, summary, currency, class_wise, teacher_wise, monthly_breakdown, recent_students } = data;
    const fmt = (val: string | number) =>
        `${currency} ${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const maxMonthIncome = Math.max(...monthly_breakdown.map((m) => Number(m.income)), 1);

    return (
        <div className="space-y-8">
            {/* Header + Month Switcher + Quick Report Export */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        {institute.name} — Academy Dashboard
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Complete academy overview: class &amp; teacher counts, card-wise student breakdown, and monthly income analytics.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1 bg-white p-1.5 rounded-xl border border-slate-200/80 shadow-xs">
                        <button
                            type="button"
                            onClick={() => setBillingMonth((m) => shiftYM(m, -1))}
                            className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <input
                            type="month"
                            value={billingMonth}
                            onChange={(e) => e.target.value && setBillingMonth(e.target.value)}
                            className="px-2 text-xs font-bold text-dark-forest focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => setBillingMonth((m) => shiftYM(m, 1))}
                            className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={() => downloadInstituteReportCsv(data)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-brand-300 text-dark-forest text-xs font-bold cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5 text-brand-600" />
                        <span>CSV</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => printInstituteReport(data)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-brand-300 text-dark-forest text-xs font-bold cursor-pointer"
                    >
                        <Printer className="w-3.5 h-3.5 text-brand-600" />
                        <span>Print</span>
                    </button>
                    <Link
                        to="/admin/reports"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-sm"
                    >
                        <FileBarChart2 className="w-4 h-4" />
                        <span>Income &amp; Reports</span>
                    </Link>
                </div>
            </div>

            {/* Row 1: Academy Core Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard
                    label="Total Classes & Teachers"
                    value={`${summary.class_count} / ${summary.teacher_count}`}
                    subtext={`${summary.class_count} active classes · ${summary.teacher_count} teachers`}
                    icon={<School className="w-5 h-5" />}
                    accent="forest"
                />
                <StatCard
                    label="Students & Payment Cards"
                    value={summary.student_count}
                    subtext={`Full: ${summary.full_card_count} · Half: ${summary.half_card_count} · Free: ${summary.free_card_count}`}
                    icon={<GraduationCap className="w-5 h-5" />}
                    accent="blue"
                />
                <StatCard
                    label={`Academy Income (${data.billing_month})`}
                    value={fmt(summary.selected_month_income)}
                    subtext={`${summary.selected_month_paid_count} Paid · Pending: ${fmt(summary.selected_month_pending)}`}
                    icon={<Wallet className="w-5 h-5" />}
                    accent="brand"
                />
                <StatCard
                    label={`Past Month (${data.previous_month})`}
                    value={fmt(summary.previous_month_income)}
                    subtext={`All-Time Total: ${fmt(summary.all_time_income)}`}
                    icon={<TrendingUp className="w-5 h-5" />}
                    accent="purple"
                />
            </div>

            {/* Class-Wise Student Total (Full / Half / Free) & Class-Wise Income */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h2 className="font-bold text-sm text-dark-forest">
                            Class-Wise Students (Full / Half / Free Cards) &amp; Class-Wise Income ({data.billing_month})
                        </h2>
                    </div>
                    <Link to="/admin/reports" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
                        Full Report <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3">Class &amp; Teacher</th>
                                <th className="px-4 py-3 text-center">Total</th>
                                <th className="px-4 py-3 text-center">Full Card</th>
                                <th className="px-4 py-3 text-center">Half Card</th>
                                <th className="px-4 py-3 text-center">Free Card</th>
                                <th className="px-4 py-3 text-right">{data.billing_month} Income</th>
                                <th className="px-5 py-3 text-right">{data.previous_month} Income</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {class_wise.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                                        No classes created yet.
                                    </td>
                                </tr>
                            ) : (
                                class_wise.map((cls) => (
                                    <tr key={cls.class_id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{cls.class_name}</div>
                                            <div className="text-xs text-slate-400">{cls.teacher_name}</div>
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-extrabold text-dark-forest">
                                            {cls.total_students}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <Badge variant="emerald">{cls.full_card_count}</Badge>
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <Badge variant="amber">{cls.half_card_count}</Badge>
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <Badge variant="blue">{cls.free_card_count}</Badge>
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-bold text-brand-700">
                                            {fmt(cls.selected_month_income)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right font-semibold text-dark-muted">
                                            {fmt(cls.previous_month_income)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Teacher-Wise Income + Monthly Income Trend Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Teacher-Wise Income */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-brand-600" />
                            <h2 className="font-bold text-sm text-dark-forest">Teacher-Wise Income ({data.billing_month})</h2>
                        </div>
                        <Link to="/admin/reports" className="text-xs font-semibold text-brand-600 hover:underline">
                            Details
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {teacher_wise.length === 0 ? (
                            <div className="p-8 text-center text-xs text-slate-400">No teachers added yet.</div>
                        ) : (
                            teacher_wise.map((t) => (
                                <div key={t.teacher_id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                                    <div>
                                        <div className="font-bold text-sm text-dark-forest">{t.teacher_name}</div>
                                        <div className="text-xs text-dark-muted">
                                            {t.class_count} classes · {t.unique_students} students ({t.full_card_count}F / {t.half_card_count}H / {t.free_card_count}Fr)
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-sm text-brand-700">{fmt(t.selected_month_income)}</div>
                                        <div className="text-[11px] text-slate-400">Prev: {fmt(t.previous_month_income)}</div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Monthly Income Bar Chart */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-sm text-dark-forest">Monthly Academy Income ({data.year})</h2>
                        <Badge variant="emerald">
                            {fmt(monthly_breakdown.reduce((s, m) => s + Number(m.income), 0))}
                        </Badge>
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 items-end h-44 pt-2">
                        {monthly_breakdown.map((m) => {
                            const val = Number(m.income);
                            const hPct = val > 0 ? Math.max(12, Math.round((val / maxMonthIncome) * 100)) : 5;
                            return (
                                <button
                                    key={m.billing_month}
                                    type="button"
                                    onClick={() => setBillingMonth(m.billing_month)}
                                    title={`${m.label}: ${fmt(m.income)}`}
                                    className="flex flex-col items-center gap-1 h-full justify-end cursor-pointer group"
                                >
                                    <div className="w-full flex-1 flex items-end justify-center">
                                        <div
                                            style={{ height: `${hPct}%` }}
                                            className={`w-full max-w-[26px] rounded-t-md transition-all ${
                                                m.is_selected
                                                    ? 'bg-brand-500'
                                                    : 'bg-brand-200/80 group-hover:bg-brand-400'
                                            }`}
                                        />
                                    </div>
                                    <span className={`text-[9px] font-bold ${m.is_selected ? 'text-brand-700' : 'text-slate-400'}`}>
                                        {m.short_label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Recently Enrolled Students */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-bold text-sm text-dark-forest">Recently Enrolled Students</h2>
                    <Link to="/admin/students" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
                        Manage Students <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="divide-y divide-slate-100">
                    {recent_students.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">No students registered yet.</div>
                    ) : (
                        recent_students.map((st) => (
                            <div key={st.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="font-semibold text-sm text-dark-forest truncate">{st.full_name}</div>
                                    <div className="text-xs text-dark-muted truncate">
                                        {st.student_code} · {st.email}
                                    </div>
                                </div>
                                <div className="flex flex-wrap justify-end gap-1">
                                    {st.enrollments.slice(0, 2).map((en) => (
                                        <PaymentTypeBadge key={en.id} type={en.payment_type} />
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
