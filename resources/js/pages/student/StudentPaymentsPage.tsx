import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, StudentFeeHistoryResponse } from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const StudentPaymentsPage: React.FC = () => {
    const [year, setYear] = useState(new Date().getFullYear());
    const [data, setData] = useState<StudentFeeHistoryResponse | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchPayments = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<StudentFeeHistoryResponse>>('/student/payments', {
                params: { year },
            });
            setData(res.data.data);
        } finally {
            setLoading(false);
        }
    }, [year]);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        My Class Fee Payments
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Check which months are paid or pending for each of your enrolled classes and view your payment receipts.
                    </p>
                </div>

                <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs self-start">
                    <button
                        type="button"
                        onClick={() => setYear((y) => y - 1)}
                        className="p-2 rounded-xl hover:bg-slate-100 text-dark-forest cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-bold text-dark-forest">{year}</span>
                    <button
                        type="button"
                        onClick={() => setYear((y) => y + 1)}
                        className="p-2 rounded-xl hover:bg-slate-100 text-dark-forest cursor-pointer"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {loading || !data ? (
                <div className="py-12 text-center text-sm text-slate-400">Loading payment records...</div>
            ) : (
                <>
                    {/* 12-Month Payment Status Grid per Class */}
                    <div className="space-y-4">
                        {data.class_schedules.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-400">
                                No enrolled classes found.
                            </div>
                        ) : (
                            data.class_schedules.map((sched) => (
                                <div
                                    key={sched.enrollment_id}
                                    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <div className="font-bold text-dark-forest">{sched.school_class.name}</div>
                                            <div className="text-xs text-dark-muted mt-0.5 flex items-center gap-2 flex-wrap">
                                                <PaymentTypeBadge type={sched.payment_type} />
                                                <span>
                                                    Monthly Fee:{' '}
                                                    <strong>
                                                        {sched.currency} {Number(sched.monthly_fee).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </strong>
                                                </span>
                                            </div>
                                        </div>
                                        <Badge variant="emerald">
                                            {sched.paid_months_in_year} / 12 months paid in {year}
                                        </Badge>
                                    </div>

                                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
                                        {sched.months.map((cell) => (
                                            <div
                                                key={cell.billing_month}
                                                className={`p-2.5 rounded-xl border text-center flex flex-col items-center justify-center ${
                                                    cell.is_paid
                                                        ? 'bg-brand-50 border-brand-200'
                                                        : 'bg-slate-50 border-slate-200'
                                                }`}
                                            >
                                                <span
                                                    className={`text-xs font-bold ${
                                                        cell.is_paid ? 'text-brand-800' : 'text-slate-600'
                                                    }`}
                                                >
                                                    {MONTH_SHORT[cell.month - 1]}
                                                </span>
                                                {cell.is_paid ? (
                                                    <>
                                                        <CheckCircle2 className="w-4 h-4 text-brand-600 mt-1" />
                                                        <span className="text-[10px] font-semibold text-brand-700 mt-0.5">
                                                            Paid
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Clock className="w-4 h-4 text-slate-300 mt-1" />
                                                        <span className="text-[10px] font-medium text-slate-400 mt-0.5">
                                                            Unpaid
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* All Receipts Table */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="font-bold text-sm text-dark-forest">Payment Receipts History</h2>
                            <span className="text-xs font-bold text-brand-700">
                                Total Paid: {data.summary.currency} {Number(data.summary.total_amount_paid).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                        <th className="px-5 py-3">Receipt No</th>
                                        <th className="px-5 py-3">Month</th>
                                        <th className="px-5 py-3">Class</th>
                                        <th className="px-5 py-3">Card Type</th>
                                        <th className="px-5 py-3">Amount</th>
                                        <th className="px-5 py-3">Paid Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {data.payments.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                                                No fee payments recorded yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        data.payments.map((p) => (
                                            <tr key={p.id} className="hover:bg-slate-50/60">
                                                <td className="px-5 py-3.5 font-mono text-xs font-bold text-dark-forest">
                                                    {p.receipt_no || '—'}
                                                </td>
                                                <td className="px-5 py-3.5 font-semibold text-dark-forest">
                                                    {p.billing_month}
                                                </td>
                                                <td className="px-5 py-3.5 text-dark-forest">
                                                    {p.school_class?.name || '—'}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <PaymentTypeBadge type={p.payment_type} />
                                                </td>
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
                </>
            )}
        </div>
    );
};
