import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    School,
    GraduationCap,
    Wallet,
    TrendingUp,
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    FileBarChart2,
    Download,
    Printer,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, TeacherAnalyticsReport } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { downloadTeacherFullReportCsv, printTeacherFullReport } from '@/lib/reportExport';

function getCurrentYM(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shiftYM(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const TeacherDashboard: React.FC = () => {
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [data, setData] = useState<TeacherAnalyticsReport | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<TeacherAnalyticsReport>>('/teacher/dashboard', {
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
        return <div className="py-16 text-center text-sm text-dark-muted">Loading teacher analytics...</div>;
    }

    const { teacher, summary, currency, class_wise, monthly_breakdown } = data;
    const fmt = (val: string | number) =>
        `${currency} ${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const maxMonthly = Math.max(...monthly_breakdown.map((m) => Number(m.income)), 1);

    return (
        <div className="space-y-8">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        Welcome, {teacher.display_name}
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Delivered classes, class-wise Full / Half / Free Card student counts, and your monthly full &amp; class-wise income.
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
                        onClick={() => downloadTeacherFullReportCsv(data)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-brand-300 text-dark-forest text-xs font-bold cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5 text-brand-600" />
                        <span>CSV</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => printTeacherFullReport(data)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-brand-300 text-dark-forest text-xs font-bold cursor-pointer"
                    >
                        <Printer className="w-3.5 h-3.5 text-brand-600" />
                        <span>Print</span>
                    </button>
                    <Link
                        to="/teacher/reports"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-sm"
                    >
                        <FileBarChart2 className="w-4 h-4" />
                        <span>Income &amp; Reports</span>
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard
                    label="Classes Delivered"
                    value={summary.class_count}
                    subtext={`${summary.total_enrollments} total enrollments`}
                    icon={<School className="w-5 h-5" />}
                    accent="forest"
                />
                <StatCard
                    label="My Students & Cards"
                    value={summary.student_count}
                    subtext={`Full: ${summary.full_card_count} · Half: ${summary.half_card_count} · Free: ${summary.free_card_count}`}
                    icon={<GraduationCap className="w-5 h-5" />}
                    accent="blue"
                />
                <StatCard
                    label={`Full Income (${data.billing_month})`}
                    value={fmt(summary.selected_month_income)}
                    subtext={`${summary.selected_month_paid_count} Paid · Pending: ${fmt(summary.selected_month_pending)}`}
                    icon={<Wallet className="w-5 h-5" />}
                    accent="brand"
                />
                <StatCard
                    label={`Past Month (${data.previous_month})`}
                    value={fmt(summary.previous_month_income)}
                    subtext={`Past Total: ${fmt(summary.past_months_total_income)} · All-Time: ${fmt(summary.all_time_income)}`}
                    icon={<TrendingUp className="w-5 h-5" />}
                    accent="purple"
                />
            </div>

            {/* Class-Wise Student Total (Full / Half / Free Cards) & Class-Wise Income */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-bold text-sm text-dark-forest">
                        Class-Wise Students (Full / Half / Free) &amp; Class-Wise Income ({data.billing_month})
                    </h2>
                    <Link to="/teacher/reports" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
                        Class Reports <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3">Class Name</th>
                                <th className="px-4 py-3 text-center">Total</th>
                                <th className="px-4 py-3 text-center">Full Card</th>
                                <th className="px-4 py-3 text-center">Half Card</th>
                                <th className="px-4 py-3 text-center">Free Card</th>
                                <th className="px-4 py-3 text-right">{data.billing_month} Income</th>
                                <th className="px-4 py-3 text-right">{data.previous_month} Income</th>
                                <th className="px-5 py-3 text-right">Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {class_wise.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                                        No classes assigned to you yet.
                                    </td>
                                </tr>
                            ) : (
                                class_wise.map((cls) => (
                                    <tr key={cls.class_id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{cls.class_name}</div>
                                            <div className="text-xs text-slate-400">
                                                {cls.paid_count} Paid / {cls.unpaid_count} Unpaid ({cls.collection_rate}%)
                                            </div>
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
                                        <td className="px-4 py-3.5 text-right font-semibold text-dark-muted">
                                            {fmt(cls.previous_month_income)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <Link
                                                to={`/teacher/classes/${cls.class_id}`}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-mint text-brand-800 hover:bg-brand-100 text-xs font-bold"
                                            >
                                                Roster <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 12-Month Teacher Income Trend */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-bold text-sm text-dark-forest">
                            Monthly-Wise Full Income ({data.year})
                        </h2>
                        <p className="text-xs text-dark-muted mt-0.5">
                            Click any month bar to switch the dashboard to that month.
                        </p>
                    </div>
                    <Badge variant="emerald">
                        {data.year} Total: {fmt(monthly_breakdown.reduce((acc, m) => acc + Number(m.income), 0))}
                    </Badge>
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-44 pt-4">
                    {monthly_breakdown.map((m) => {
                        const val = Number(m.income);
                        const hPct = val > 0 ? Math.max(12, Math.round((val / maxMonthly) * 100)) : 5;
                        return (
                            <button
                                key={m.billing_month}
                                type="button"
                                onClick={() => setBillingMonth(m.billing_month)}
                                title={`${m.label}: ${fmt(m.income)} (${m.paid_count} receipts)`}
                                className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                            >
                                <span className="text-[9px] font-bold text-dark-muted truncate max-w-full">
                                    {val > 0 ? val.toLocaleString() : '0'}
                                </span>
                                <div className="w-full flex-1 flex items-end justify-center">
                                    <div
                                        style={{ height: `${hPct}%` }}
                                        className={`w-full max-w-[34px] rounded-t-lg transition-all ${
                                            m.is_selected
                                                ? 'bg-brand-500 shadow-md shadow-brand-500/30'
                                                : 'bg-brand-200/80 group-hover:bg-brand-400'
                                        }`}
                                    />
                                </div>
                                <span className={`text-[10px] font-bold ${m.is_selected ? 'text-brand-700' : 'text-slate-500'}`}>
                                    {m.short_label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
