import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Users, Wallet, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, ClassFeePayment } from '@/types';
import { PaymentTypeBadge } from '@/components/ui/Badge';
import { Combobox } from '@/components/ui/Combobox';
import { StatCard } from '@/components/ui/StatCard';

interface TeacherPaymentsPayload {
    billing_month: string;
    summary: {
        total_enrollments: number;
        paid_count: number;
        unpaid_count: number;
        total_collected: string;
        currency: string;
    };
    payments: ClassFeePayment[];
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

export const TeacherPaymentsPage: React.FC = () => {
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
    const [classFilter, setClassFilter] = useState<string | number>('');
    const [data, setData] = useState<TeacherPaymentsPayload | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<ApiEnvelope<{ classes: { id: number; name: string }[] }>>('/teacher/classes').then((res) =>
            setClasses(res.data.data.classes)
        );
    }, []);

    const fetchPayments = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<TeacherPaymentsPayload>>('/teacher/payments', {
                params: {
                    billing_month: billingMonth,
                    school_class_id: classFilter || undefined,
                },
            });
            setData(res.data.data);
        } finally {
            setLoading(false);
        }
    }, [billingMonth, classFilter]);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                    Fee Payments Analysis
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    Track collected class fee payments across your classes by month.
                </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <Combobox
                    options={classes.map((c) => ({ value: c.id, label: c.name }))}
                    value={classFilter}
                    onChange={setClassFilter}
                    placeholder="All My Classes"
                    clearable
                />
                <div className="flex items-center gap-2 justify-end">
                    <button
                        type="button"
                        onClick={() => setBillingMonth((m) => shiftYM(m, -1))}
                        className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <input
                        type="month"
                        value={billingMonth}
                        onChange={(e) => e.target.value && setBillingMonth(e.target.value)}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-dark-forest"
                    />
                    <button
                        type="button"
                        onClick={() => setBillingMonth((m) => shiftYM(m, 1))}
                        className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {data && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="Total Enrollments"
                        value={data.summary.total_enrollments}
                        icon={<Users className="w-5 h-5" />}
                        accent="forest"
                    />
                    <StatCard
                        label="Paid"
                        value={data.summary.paid_count}
                        icon={<CheckCircle2 className="w-5 h-5" />}
                        accent="brand"
                    />
                    <StatCard
                        label="Unpaid"
                        value={data.summary.unpaid_count}
                        icon={<Clock className="w-5 h-5" />}
                        accent="amber"
                    />
                    <StatCard
                        label="Collected Amount"
                        value={`${data.summary.currency} ${Number(data.summary.total_collected).toLocaleString()}`}
                        icon={<Wallet className="w-5 h-5" />}
                        accent="blue"
                    />
                </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                    <h2 className="font-bold text-sm text-dark-forest">Recorded Fee Payments ({billingMonth})</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3">Receipt</th>
                                <th className="px-5 py-3">Student</th>
                                <th className="px-5 py-3">Class</th>
                                <th className="px-5 py-3">Card Type</th>
                                <th className="px-5 py-3">Amount</th>
                                <th className="px-5 py-3">Paid Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : !data || data.payments.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">No payments recorded for this month.</td></tr>
                            ) : (
                                data.payments.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-dark-forest">
                                            {p.receipt_no || '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{p.student?.full_name}</div>
                                            <div className="text-xs text-slate-400">{p.student?.student_code}</div>
                                        </td>
                                        <td className="px-5 py-3.5 text-dark-forest">{p.school_class?.name}</td>
                                        <td className="px-5 py-3.5"><PaymentTypeBadge type={p.payment_type} /></td>
                                        <td className="px-5 py-3.5 font-bold text-brand-700">
                                            {p.currency} {Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                            {new Date(p.paid_at).toLocaleString()}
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
