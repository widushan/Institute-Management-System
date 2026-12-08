import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Building2,
    Inbox,
    Wallet,
    GraduationCap,
    ArrowRight,
    FileBarChart2,
    ChevronLeft,
    ChevronRight,
    TrendingUp,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, InstituteSubmission } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';

interface InstituteLeaderboardItem {
    id: number;
    name: string;
    district: string | null;
    logo_url: string | null;
    status: string;
    class_count: number;
    teacher_count: number;
    student_count: number;
    full_card_count: number;
    half_card_count: number;
    free_card_count: number;
    selected_month_income: string;
    previous_month_income: string;
    all_time_income: string;
    currency: string;
}

interface DashboardData {
    billing_month: string;
    stats: {
        total_institutes: number;
        active_institutes: number;
        blocked_institutes: number;
        pending_submissions: number;
        total_submissions: number;
        total_admins: number;
        total_admin_assistants: number;
        total_teachers: number;
        total_students: number;
        total_classes: number;
    };
    finance: {
        billing_month: string;
        previous_month: string;
        currency: string;
        platform_selected_month_income: string;
        platform_previous_month_income: string;
        platform_all_time_income: string;
        institute_leaderboard: InstituteLeaderboardItem[];
    };
    recent_submissions: InstituteSubmission[];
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

export const SuperAdminDashboard: React.FC = () => {
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<DashboardData>>('/super-admin/dashboard', {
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
        return <div className="py-16 text-center text-sm text-dark-muted">Loading platform intelligence...</div>;
    }

    const { stats, finance, recent_submissions } = data;
    const fmt = (c: string, val: string | number) =>
        `${c} ${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
        <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        Platform Overview &amp; Financial Intelligence
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Monitor institute growth, academy-wide class/teacher/student counts, and monthly income across every institute.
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
                    <Link
                        to="/super-admin/reports"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-dark-forest hover:bg-brand-900 text-white text-xs font-bold shadow-xs"
                    >
                        <FileBarChart2 className="w-4 h-4" />
                        <span>Institute Reports</span>
                    </Link>
                    <Link
                        to="/super-admin/institutes"
                        className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-sm"
                    >
                        + Add Institute
                    </Link>
                </div>
            </div>

            {/* Primary Platform KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard
                    label="Institutes"
                    value={stats.total_institutes}
                    subtext={`${stats.active_institutes} active · ${stats.blocked_institutes} blocked`}
                    icon={<Building2 className="w-5 h-5" />}
                    accent="forest"
                />
                <StatCard
                    label="Classes, Teachers & Students"
                    value={stats.total_students}
                    subtext={`${stats.total_classes} classes · ${stats.total_teachers} teachers`}
                    icon={<GraduationCap className="w-5 h-5" />}
                    accent="blue"
                />
                <StatCard
                    label={`Platform Income (${finance.billing_month})`}
                    value={fmt(finance.currency, finance.platform_selected_month_income)}
                    subtext={`Prev (${finance.previous_month}): ${fmt(finance.currency, finance.platform_previous_month_income)}`}
                    icon={<Wallet className="w-5 h-5" />}
                    accent="brand"
                />
                <StatCard
                    label="All-Time Income & Requests"
                    value={fmt(finance.currency, finance.platform_all_time_income)}
                    subtext={`${stats.pending_submissions} pending onboarding submissions`}
                    icon={<TrendingUp className="w-5 h-5" />}
                    accent="purple"
                />
            </div>

            {/* Institute-Wise Financial & Enrollment Leaderboard */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-bold text-sm text-dark-forest">
                            Institute-Wise Academy Performance ({finance.billing_month})
                        </h2>
                        <p className="text-xs text-dark-muted mt-0.5">
                            Click &ldquo;Full Report&rdquo; on any institute to inspect class-wise students, teacher-wise income, and download/print monthly reports.
                        </p>
                    </div>
                    <Link
                        to="/super-admin/reports"
                        className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1"
                    >
                        Open Reports Studio <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Institute</th>
                                <th className="px-4 py-3.5 text-center">Classes / Teachers</th>
                                <th className="px-4 py-3.5 text-center">Students (F / H / Fr)</th>
                                <th className="px-4 py-3.5 text-right">{finance.billing_month} Income</th>
                                <th className="px-4 py-3.5 text-right">{finance.previous_month} Income</th>
                                <th className="px-4 py-3.5 text-right">All-Time Income</th>
                                <th className="px-5 py-3.5 text-right">Report</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {finance.institute_leaderboard.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                                        No institutes registered yet.
                                    </td>
                                </tr>
                            ) : (
                                finance.institute_leaderboard.map((inst) => (
                                    <tr key={inst.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2.5">
                                                {inst.logo_url ? (
                                                    <img
                                                        src={inst.logo_url}
                                                        alt={inst.name}
                                                        className="w-8 h-8 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                                                        <Building2 className="w-4 h-4" />
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-bold text-dark-forest flex items-center gap-2">
                                                        <span>{inst.name}</span>
                                                        {inst.status === 'suspended' && <Badge variant="red">Blocked</Badge>}
                                                    </div>
                                                    <div className="text-xs text-slate-400">{inst.district || '—'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-semibold text-dark-forest">
                                            {inst.class_count} / {inst.teacher_count}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <div className="font-bold text-dark-forest">{inst.student_count}</div>
                                            <div className="text-[10px] text-dark-muted">
                                                {inst.full_card_count}F · {inst.half_card_count}H · {inst.free_card_count}Fr
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-bold text-brand-700">
                                            {fmt(inst.currency, inst.selected_month_income)}
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-semibold text-dark-muted">
                                            {fmt(inst.currency, inst.previous_month_income)}
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-bold text-dark-forest">
                                            {fmt(inst.currency, inst.all_time_income)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <Link
                                                to={`/super-admin/reports?instituteId=${inst.id}&month=${billingMonth}`}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-mint text-brand-800 hover:bg-brand-100 text-xs font-bold"
                                            >
                                                <FileBarChart2 className="w-3.5 h-3.5" />
                                                <span>Full Report</span>
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Recent Onboarding Submissions */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Inbox className="w-4 h-4 text-brand-600" />
                        <h2 className="font-bold text-dark-forest text-sm">Recent Onboarding Submissions</h2>
                    </div>
                    <Link
                        to="/super-admin/submissions"
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                    >
                        View all ({stats.total_submissions}) <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="divide-y divide-slate-100">
                    {recent_submissions.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">No submissions received yet.</div>
                    ) : (
                        recent_submissions.map((sub) => (
                            <div key={sub.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70">
                                <div className="min-w-0">
                                    <div className="font-semibold text-sm text-dark-forest truncate">{sub.institute_name}</div>
                                    <div className="text-xs text-dark-muted truncate">
                                        {sub.owner_name} · {sub.owner_email}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <Badge
                                        variant={
                                            sub.status === 'registered'
                                                ? 'emerald'
                                                : sub.status === 'rejected'
                                                ? 'red'
                                                : 'amber'
                                        }
                                    >
                                        {sub.status}
                                    </Badge>
                                    {sub.status === 'pending' && (
                                        <Link
                                            to={`/super-admin/institutes?fromSubmission=${sub.id}`}
                                            className="text-xs font-semibold text-brand-600 hover:underline"
                                        >
                                            Register
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
