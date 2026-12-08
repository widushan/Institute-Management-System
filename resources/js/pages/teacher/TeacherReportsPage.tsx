import React, { useCallback, useEffect, useState } from 'react';
import {
    Download,
    Printer,
    ChevronLeft,
    ChevronRight,
    Calendar,
    Wallet,
    TrendingUp,
    School,
    GraduationCap,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, TeacherAnalyticsReport } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Combobox } from '@/components/ui/Combobox';
import { useToast } from '@/components/ui/Toast';
import {
    downloadTeacherClassReportCsv,
    downloadTeacherFullReportCsv,
    printTeacherClassReport,
    printTeacherFullReport,
} from '@/lib/reportExport';

type ReportMode = 'full_income' | 'class_wise';

function getCurrentYM(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shiftYM(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const TeacherReportsPage: React.FC = () => {
    const toast = useToast();
    const [mode, setMode] = useState<ReportMode>('full_income');
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [year, setYear] = useState<number>(new Date().getFullYear());
    const [selectedClassId, setSelectedClassId] = useState<string | number>('');
    const [report, setReport] = useState<TeacherAnalyticsReport | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<TeacherAnalyticsReport>>('/teacher/reports/income', {
                params: { billing_month: billingMonth, year },
            });
            const data = res.data.data;
            setReport(data);
            if (!selectedClassId && data.class_wise.length > 0) {
                setSelectedClassId(data.class_wise[0].class_id);
            }
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load teacher income report.'));
        } finally {
            setLoading(false);
        }
    }, [billingMonth, year, toast]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handleMonthChange = (ym: string) => {
        setBillingMonth(ym);
        const y = Number(ym.split('-')[0]);
        if (y && y !== year) setYear(y);
    };

    const selectedClass = report?.class_wise.find((c) => String(c.class_id) === String(selectedClassId)) || null;

    const fmt = (currency: string, val: string | number) =>
        `${currency} ${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        Teacher Income &amp; Class Reports
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Generate, download (CSV), and print monthly reports for your full teaching income and individual classes.
                    </p>
                </div>

                <div className="inline-flex bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs self-start">
                    <button
                        type="button"
                        onClick={() => setMode('full_income')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            mode === 'full_income'
                                ? 'bg-dark-forest text-white'
                                : 'text-dark-muted hover:text-dark-forest'
                        }`}
                    >
                        Teacher Full Monthly Income
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('class_wise')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            mode === 'class_wise'
                                ? 'bg-dark-forest text-white'
                                : 'text-dark-muted hover:text-dark-forest'
                        }`}
                    >
                        Class-Wise Monthly Income
                    </button>
                </div>
            </div>

            {/* Period Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <button
                            type="button"
                            onClick={() => handleMonthChange(shiftYM(billingMonth, -1))}
                            className="p-1.5 rounded-lg hover:bg-white cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <input
                            type="month"
                            value={billingMonth}
                            onChange={(e) => e.target.value && handleMonthChange(e.target.value)}
                            className="bg-transparent px-2 text-xs font-bold text-dark-forest focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => handleMonthChange(shiftYM(billingMonth, 1))}
                            className="p-1.5 rounded-lg hover:bg-white cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <Calendar className="w-3.5 h-3.5 text-brand-600 ml-1.5" />
                        <button
                            type="button"
                            onClick={() => setYear((y) => y - 1)}
                            className="p-1 rounded-lg hover:bg-white cursor-pointer"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 text-xs font-bold text-dark-forest">{year}</span>
                        <button
                            type="button"
                            onClick={() => setYear((y) => y + 1)}
                            className="p-1 rounded-lg hover:bg-white cursor-pointer"
                        >
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {report && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        {mode === 'full_income' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => downloadTeacherFullReportCsv(report)}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-300 bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold cursor-pointer"
                                >
                                    <Download className="w-4 h-4" />
                                    <span>Download Full Income CSV</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => printTeacherFullReport(report)}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dark-forest hover:bg-brand-900 text-white text-xs font-bold shadow-sm cursor-pointer"
                                >
                                    <Printer className="w-4 h-4" />
                                    <span>Print / Save PDF</span>
                                </button>
                            </>
                        ) : (
                            selectedClass && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => downloadTeacherClassReportCsv(report, selectedClass)}
                                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-300 bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold cursor-pointer"
                                    >
                                        <Download className="w-4 h-4" />
                                        <span>Download Class CSV</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => printTeacherClassReport(report, selectedClass)}
                                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dark-forest hover:bg-brand-900 text-white text-xs font-bold shadow-sm cursor-pointer"
                                    >
                                        <Printer className="w-4 h-4" />
                                        <span>Print Class Report</span>
                                    </button>
                                </>
                            )
                        )}
                    </div>
                )}
            </div>

            {loading || !report ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                    Loading teacher income report...
                </div>
            ) : mode === 'full_income' ? (
                /* =============================================================
                 * MODE 1: TEACHER MONTHLY FULL INCOME REPORT
                 * ============================================================= */
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                        <StatCard
                            label="Classes & Students"
                            value={`${report.summary.class_count} / ${report.summary.student_count}`}
                            subtext={`Full: ${report.summary.full_card_count} · Half: ${report.summary.half_card_count} · Free: ${report.summary.free_card_count}`}
                            icon={<School className="w-5 h-5" />}
                            accent="forest"
                        />
                        <StatCard
                            label={`Income (${report.billing_month})`}
                            value={fmt(report.currency, report.summary.selected_month_income)}
                            subtext={`Pending: ${fmt(report.currency, report.summary.selected_month_pending)}`}
                            icon={<Wallet className="w-5 h-5" />}
                            accent="brand"
                        />
                        <StatCard
                            label={`Previous Month (${report.previous_month})`}
                            value={fmt(report.currency, report.summary.previous_month_income)}
                            subtext={`All Past Months: ${fmt(report.currency, report.summary.past_months_total_income)}`}
                            icon={<TrendingUp className="w-5 h-5" />}
                            accent="amber"
                        />
                        <StatCard
                            label="All-Time Full Income"
                            value={fmt(report.currency, report.summary.all_time_income)}
                            subtext={`Calendar Year ${report.year}`}
                            icon={<GraduationCap className="w-5 h-5" />}
                            accent="blue"
                        />
                    </div>

                    {/* Class-wise Summary Table */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100">
                            <h2 className="font-bold text-sm text-dark-forest">
                                Class-Wise Student Cards &amp; Income Contribution ({report.billing_month})
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                        <th className="px-5 py-3">Class</th>
                                        <th className="px-4 py-3 text-center">Total</th>
                                        <th className="px-4 py-3 text-center">Full</th>
                                        <th className="px-4 py-3 text-center">Half</th>
                                        <th className="px-4 py-3 text-center">Free</th>
                                        <th className="px-4 py-3 text-right">{report.billing_month}</th>
                                        <th className="px-4 py-3 text-right">{report.previous_month}</th>
                                        <th className="px-5 py-3 text-right">All-Time</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {report.class_wise.map((cls) => (
                                        <tr key={cls.class_id} className="hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5 font-bold text-dark-forest">{cls.class_name}</td>
                                            <td className="px-4 py-3.5 text-center font-extrabold">{cls.total_students}</td>
                                            <td className="px-4 py-3.5 text-center"><Badge variant="emerald">{cls.full_card_count}</Badge></td>
                                            <td className="px-4 py-3.5 text-center"><Badge variant="amber">{cls.half_card_count}</Badge></td>
                                            <td className="px-4 py-3.5 text-center"><Badge variant="blue">{cls.free_card_count}</Badge></td>
                                            <td className="px-4 py-3.5 text-right font-bold text-brand-700">{fmt(cls.currency, cls.selected_month_income)}</td>
                                            <td className="px-4 py-3.5 text-right text-dark-muted">{fmt(cls.currency, cls.previous_month_income)}</td>
                                            <td className="px-5 py-3.5 text-right font-bold text-dark-forest">{fmt(cls.currency, cls.all_time_income)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Monthly-Wise Table (Jan - Dec) */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="font-bold text-sm text-dark-forest">
                                Monthly-Wise Full Income Table ({report.year})
                            </h2>
                            <Badge variant="emerald">
                                Total: {fmt(report.currency, report.monthly_breakdown.reduce((a, m) => a + Number(m.income), 0))}
                            </Badge>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                        <th className="px-5 py-3">Month</th>
                                        <th className="px-5 py-3 text-center">Paid Receipts</th>
                                        <th className="px-5 py-3 text-right">Monthly Income</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {report.monthly_breakdown.map((m) => (
                                        <tr
                                            key={m.billing_month}
                                            className={m.is_selected ? 'bg-brand-50/60' : 'hover:bg-slate-50/60'}
                                        >
                                            <td className="px-5 py-3 font-bold text-dark-forest">
                                                {m.label} {m.is_selected && <Badge variant="forest" className="ml-2">Selected</Badge>}
                                            </td>
                                            <td className="px-5 py-3 text-center text-dark-muted">{m.paid_count}</td>
                                            <td className="px-5 py-3 text-right font-bold text-brand-700">
                                                {fmt(m.currency, m.income)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : (
                /* =============================================================
                 * MODE 2: CLASS-WISE MONTHLY INCOME REPORT
                 * ============================================================= */
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-dark-forest shrink-0">
                            Select Class for Report:
                        </div>
                        <div className="flex-1 max-w-md">
                            <Combobox
                                options={report.class_wise.map((c) => ({
                                    value: c.class_id,
                                    label: c.class_name,
                                    sublabel: `${c.total_students} students · ${fmt(c.currency, c.selected_month_income)} (${report.billing_month})`,
                                }))}
                                value={selectedClassId}
                                onChange={setSelectedClassId}
                                placeholder="Search & select class..."
                            />
                        </div>
                    </div>

                    {!selectedClass ? (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                            Select one of your classes above to view its monthly-wise income report.
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                <StatCard
                                    label="Class Students"
                                    value={selectedClass.total_students}
                                    subtext={`Full: ${selectedClass.full_card_count} · Half: ${selectedClass.half_card_count} · Free: ${selectedClass.free_card_count}`}
                                    icon={<GraduationCap className="w-5 h-5" />}
                                    accent="forest"
                                />
                                <StatCard
                                    label={`Income (${report.billing_month})`}
                                    value={fmt(selectedClass.currency, selectedClass.selected_month_income)}
                                    subtext={`${selectedClass.paid_count} Paid · ${selectedClass.unpaid_count} Unpaid`}
                                    icon={<Wallet className="w-5 h-5" />}
                                    accent="brand"
                                />
                                <StatCard
                                    label={`Previous (${report.previous_month})`}
                                    value={fmt(selectedClass.currency, selectedClass.previous_month_income)}
                                    subtext={`Past Total: ${fmt(selectedClass.currency, selectedClass.past_months_income)}`}
                                    icon={<TrendingUp className="w-5 h-5" />}
                                    accent="amber"
                                />
                                <StatCard
                                    label="Class All-Time Income"
                                    value={fmt(selectedClass.currency, selectedClass.all_time_income)}
                                    subtext={selectedClass.class_name}
                                    icon={<School className="w-5 h-5" />}
                                    accent="blue"
                                />
                            </div>

                            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="font-bold text-sm text-dark-forest">
                                        Monthly-Wise Income for {selectedClass.class_name} ({report.year})
                                    </h2>
                                    <Badge variant="emerald">
                                        {report.year} Total:{' '}
                                        {fmt(
                                            selectedClass.currency,
                                            (selectedClass.monthly_breakdown || []).reduce(
                                                (a, m) => a + Number(m.income),
                                                0
                                            )
                                        )}
                                    </Badge>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-sm">
                                        <thead>
                                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                                <th className="px-5 py-3">Month</th>
                                                <th className="px-5 py-3 text-center">Paid Receipts</th>
                                                <th className="px-5 py-3 text-right">Class Income</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {(selectedClass.monthly_breakdown || []).map((m) => (
                                                <tr
                                                    key={m.billing_month}
                                                    className={m.is_selected ? 'bg-brand-50/60' : 'hover:bg-slate-50/60'}
                                                >
                                                    <td className="px-5 py-3 font-bold text-dark-forest">
                                                        {m.label} {m.is_selected && <Badge variant="forest" className="ml-2">Selected</Badge>}
                                                    </td>
                                                    <td className="px-5 py-3 text-center text-dark-muted">{m.paid_count}</td>
                                                    <td className="px-5 py-3 text-right font-bold text-brand-700">
                                                        {fmt(m.currency, m.income)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};
