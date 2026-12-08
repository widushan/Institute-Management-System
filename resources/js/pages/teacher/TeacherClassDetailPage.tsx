import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    Search,
    Users,
    Wallet,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, ClassFeePayment, PaymentCardType, SchoolClass, Student } from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import { useToast } from '@/components/ui/Toast';

interface TeacherClassDetailPayload {
    school_class: SchoolClass;
    billing_month: string;
    summary: {
        total_students: number;
        paid_count: number;
        unpaid_count: number;
        total_collected: string;
        total_pending: string;
        currency: string;
    };
    students: {
        enrollment_id: number;
        student: Student;
        payment_type: PaymentCardType;
        expected_amount: string;
        currency: string;
        is_paid: boolean;
        payment: ClassFeePayment | null;
    }[];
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

export const TeacherClassDetailPage: React.FC = () => {
    const { id } = useParams();
    const toast = useToast();
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
    const [search, setSearch] = useState('');
    const [data, setData] = useState<TeacherClassDetailPayload | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDetail = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<TeacherClassDetailPayload>>(`/teacher/classes/${id}`, {
                params: {
                    billing_month: billingMonth,
                    status: statusFilter,
                    search: search || undefined,
                },
            });
            setData(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Unable to load class details.'));
        } finally {
            setLoading(false);
        }
    }, [id, billingMonth, statusFilter, search, toast]);

    useEffect(() => {
        const t = setTimeout(fetchDetail, 180);
        return () => clearTimeout(t);
    }, [fetchDetail]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link
                        to="/teacher/classes"
                        className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-dark-forest"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-dark-forest">
                            {data?.school_class.name || 'Class Details'}
                        </h1>
                        <p className="text-xs text-dark-muted mt-0.5">
                            {data?.school_class.grade?.name} · {data?.school_class.subject?.name} · Monthly student &amp; payment overview
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs self-start">
                    <button
                        type="button"
                        onClick={() => setBillingMonth((m) => shiftYM(m, -1))}
                        className="p-2 rounded-xl hover:bg-slate-100 text-dark-forest cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <input
                        type="month"
                        value={billingMonth}
                        onChange={(e) => e.target.value && setBillingMonth(e.target.value)}
                        className="px-2 py-1 text-xs font-bold text-dark-forest focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={() => setBillingMonth((m) => shiftYM(m, 1))}
                        className="p-2 rounded-xl hover:bg-slate-100 text-dark-forest cursor-pointer"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {data && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="Enrolled Students"
                        value={data.summary.total_students}
                        icon={<Users className="w-5 h-5" />}
                        accent="forest"
                    />
                    <StatCard
                        label="Paid Students"
                        value={data.summary.paid_count}
                        icon={<CheckCircle2 className="w-5 h-5" />}
                        accent="brand"
                    />
                    <StatCard
                        label="Unpaid Students"
                        value={data.summary.unpaid_count}
                        subtext={`Pending: ${data.summary.currency} ${Number(data.summary.total_pending).toLocaleString()}`}
                        icon={<Clock className="w-5 h-5" />}
                        accent="amber"
                    />
                    <StatCard
                        label="Collected"
                        value={`${data.summary.currency} ${Number(data.summary.total_collected).toLocaleString()}`}
                        icon={<Wallet className="w-5 h-5" />}
                        accent="blue"
                    />
                </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex gap-2">
                    {(['all', 'paid', 'unpaid'] as const).map((st) => (
                        <button
                            key={st}
                            onClick={() => setStatusFilter(st)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                                statusFilter === st
                                    ? st === 'paid'
                                        ? 'bg-brand-500 text-white'
                                        : st === 'unpaid'
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-dark-forest text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {st}
                        </button>
                    ))}
                </div>

                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search enrolled students..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                    />
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Student</th>
                                <th className="px-5 py-3.5">Contact</th>
                                <th className="px-5 py-3.5">Card Type</th>
                                <th className="px-5 py-3.5">Fee</th>
                                <th className="px-5 py-3.5">Status ({billingMonth})</th>
                                <th className="px-5 py-3.5">Receipt</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : !data || data.students.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">No students match your filter.</td></tr>
                            ) : (
                                data.students.map((row) => (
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
                                                        {row.student.full_name.slice(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-bold text-dark-forest">{row.student.full_name}</div>
                                                    <div className="text-xs text-slate-400">{row.student.student_code}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                            <div>{row.student.contact_no}</div>
                                            <div className="text-slate-400">{row.student.email}</div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <PaymentTypeBadge type={row.payment_type} />
                                        </td>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">
                                            {row.currency} {Number(row.is_paid && row.payment ? row.payment.amount : row.expected_amount).toLocaleString()}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {row.is_paid ? (
                                                <Badge variant="emerald">Paid</Badge>
                                            ) : (
                                                <Badge variant="amber">Unpaid</Badge>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted font-mono">
                                            {row.payment ? (
                                                <div>
                                                    <div>{row.payment.receipt_no}</div>
                                                    <div className="text-[11px] font-sans text-slate-400">
                                                        {new Date(row.payment.paid_at).toLocaleDateString()}
                                                    </div>
                                                </div>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
