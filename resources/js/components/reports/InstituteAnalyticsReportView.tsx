import React from 'react';
import {
    School,
    Users,
    GraduationCap,
    Wallet,
    TrendingUp,
    Download,
    Printer,
    ChevronLeft,
    ChevronRight,
    Calendar,
} from 'lucide-react';
import { InstituteAnalyticsReport } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { downloadInstituteReportCsv, printInstituteReport } from '@/lib/reportExport';

interface Props {
    report: InstituteAnalyticsReport;
    billingMonth: string;
    onChangeBillingMonth: (ym: string) => void;
    year: number;
    onChangeYear: (y: number) => void;
}

function shiftYM(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const InstituteAnalyticsReportView: React.FC<Props> = ({
    report,
    billingMonth,
    onChangeBillingMonth,
    year,
    onChangeYear,
}) => {
    const { summary, currency, class_wise, teacher_wise, monthly_breakdown } = report;
    const maxMonthlyIncome = Math.max(...monthly_breakdown.map((m) => Number(m.income)), 1);

    const fmt = (val: string | number) =>
        `${currency} ${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
        <div className="space-y-6">
            {/* Controls + Download / Print Action Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <button
                            type="button"
                            onClick={() => onChangeBillingMonth(shiftYM(billingMonth, -1))}
                            className="p-1.5 rounded-lg hover:bg-white text-dark-forest cursor-pointer"
                            title="Previous Month"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <input
                            type="month"
                            value={billingMonth}
                            onChange={(e) => e.target.value && onChangeBillingMonth(e.target.value)}
                            className="bg-transparent px-2 text-xs font-bold text-dark-forest focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => onChangeBillingMonth(shiftYM(billingMonth, 1))}
                            className="p-1.5 rounded-lg hover:bg-white text-dark-forest cursor-pointer"
                            title="Next Month"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <Calendar className="w-3.5 h-3.5 text-brand-600 ml-1.5" />
                        <button
                            type="button"
                            onClick={() => onChangeYear(year - 1)}
                            className="p-1 rounded-lg hover:bg-white text-dark-forest cursor-pointer"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 text-xs font-bold text-dark-forest">{year}</span>
                        <button
                            type="button"
                            onClick={() => onChangeYear(year + 1)}
                            className="p-1 rounded-lg hover:bg-white text-dark-forest cursor-pointer"
                        >
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => downloadInstituteReportCsv(report)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-300 bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                        <Download className="w-4 h-4" />
                        <span>Download CSV Report</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => printInstituteReport(report)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dark-forest hover:bg-brand-900 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                        <Printer className="w-4 h-4" />
                        <span>Print / Save PDF</span>
                    </button>
                </div>
            </div>

            {/* Row 1: Core Counts & Income Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    label="Classes & Teachers"
                    value={`${summary.class_count} / ${summary.teacher_count}`}
                    subtext={`${summary.class_count} Classes · ${summary.teacher_count} Teachers`}
                    icon={<School className="w-5 h-5" />}
                    accent="forest"
                />
                <StatCard
                    label="Total Students & Cards"
                    value={summary.student_count}
                    subtext={`Full: ${summary.full_card_count} · Half: ${summary.half_card_count} · Free: ${summary.free_card_count}`}
                    icon={<GraduationCap className="w-5 h-5" />}
                    accent="blue"
                />
                <StatCard
                    label={`Academy Income (${report.billing_month})`}
                    value={fmt(summary.selected_month_income)}
                    subtext={`Pending: ${fmt(summary.selected_month_pending)} (${summary.selected_month_paid_count} Paid)`}
                    icon={<Wallet className="w-5 h-5" />}
                    accent="brand"
                />
                <StatCard
                    label={`Past Month (${report.previous_month})`}
                    value={fmt(summary.previous_month_income)}
                    subtext={`All Past Months: ${fmt(summary.past_months_total_income)} · All-Time: ${fmt(summary.all_time_income)}`}
                    icon={<TrendingUp className="w-5 h-5" />}
                    accent="purple"
                />
            </div>

            {/* Class-Wise Student Total Count (Full / Half / Free Cards) & Class-Wise Income */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-bold text-sm text-dark-forest">
                            Class-Wise Student Counts (Full / Half / Free Cards) &amp; Class-Wise Income
                        </h2>
                        <p className="text-xs text-dark-muted mt-0.5">
                            Breakdown per class for <strong>{report.billing_month}</strong> vs. previous month (<strong>{report.previous_month}</strong>) and all-time total.
                        </p>
                    </div>
                    <Badge variant="emerald">{class_wise.length} Classes</Badge>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Class &amp; Teacher</th>
                                <th className="px-4 py-3.5 text-center">Total Students</th>
                                <th className="px-4 py-3.5 text-center">Full Card</th>
                                <th className="px-4 py-3.5 text-center">Half Card</th>
                                <th className="px-4 py-3.5 text-center">Free Card</th>
                                <th className="px-4 py-3.5 text-right">{report.billing_month} Income</th>
                                <th className="px-4 py-3.5 text-right">{report.previous_month} Income</th>
                                <th className="px-5 py-3.5 text-right">All-Time Income</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {class_wise.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                                        No classes found in this academy.
                                    </td>
                                </tr>
                            ) : (
                                class_wise.map((row) => (
                                    <tr key={row.class_id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{row.class_name}</div>
                                            <div className="text-xs text-slate-400">
                                                {row.teacher_name} · {row.paid_count} Paid / {row.unpaid_count} Unpaid
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-extrabold text-dark-forest">
                                            {row.total_students}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <Badge variant="emerald">{row.full_card_count}</Badge>
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <Badge variant="amber">{row.half_card_count}</Badge>
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <Badge variant="blue">{row.free_card_count}</Badge>
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-bold text-brand-700">
                                            {fmt(row.selected_month_income)}
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-semibold text-dark-muted">
                                            {fmt(row.previous_month_income)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right font-bold text-dark-forest">
                                            {fmt(row.all_time_income)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Teacher-Wise Income Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-brand-600" />
                        <h2 className="font-bold text-sm text-dark-forest">Teacher-Wise Income &amp; Student Breakdown</h2>
                    </div>
                    <Badge variant="forest">{teacher_wise.length} Teachers</Badge>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Teacher</th>
                                <th className="px-4 py-3.5 text-center">Classes</th>
                                <th className="px-4 py-3.5 text-center">Students</th>
                                <th className="px-4 py-3.5 text-center">Full / Half / Free</th>
                                <th className="px-4 py-3.5 text-right">{report.billing_month} Income</th>
                                <th className="px-4 py-3.5 text-right">{report.previous_month} Income</th>
                                <th className="px-5 py-3.5 text-right">All-Time Income</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {teacher_wise.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                                        No teachers found in this academy.
                                    </td>
                                </tr>
                            ) : (
                                teacher_wise.map((t) => (
                                    <tr key={t.teacher_id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{t.teacher_name}</div>
                                            <div className="text-xs text-slate-400">{t.subject_name}</div>
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-bold text-dark-forest">
                                            {t.class_count}
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-bold text-dark-forest">
                                            {t.unique_students}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <div className="inline-flex gap-1">
                                                <Badge variant="emerald">{t.full_card_count}F</Badge>
                                                <Badge variant="amber">{t.half_card_count}H</Badge>
                                                <Badge variant="blue">{t.free_card_count}Fr</Badge>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-bold text-brand-700">
                                            {fmt(t.selected_month_income)}
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-semibold text-dark-muted">
                                            {fmt(t.previous_month_income)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right font-bold text-dark-forest">
                                            {fmt(t.all_time_income)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Monthly-Wise Income Chart & Table (Jan - Dec for selected Year) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-bold text-sm text-dark-forest">
                            Monthly-Wise Academy Income ({year})
                        </h2>
                        <p className="text-xs text-dark-muted mt-0.5">
                            Click any month bar to inspect its class-wise and teacher-wise breakdown above.
                        </p>
                    </div>
                    <Badge variant="emerald">
                        {year} Total: {fmt(monthly_breakdown.reduce((acc, m) => acc + Number(m.income), 0))}
                    </Badge>
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-44 pt-4">
                    {monthly_breakdown.map((m) => {
                        const val = Number(m.income);
                        const hPct = val > 0 ? Math.max(12, Math.round((val / maxMonthlyIncome) * 100)) : 5;
                        return (
                            <button
                                key={m.billing_month}
                                type="button"
                                onClick={() => onChangeBillingMonth(m.billing_month)}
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
                                <span
                                    className={`text-[10px] font-bold ${
                                        m.is_selected ? 'text-brand-700' : 'text-slate-500'
                                    }`}
                                >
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
