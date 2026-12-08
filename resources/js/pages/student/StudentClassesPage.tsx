import React, { useCallback, useEffect, useState } from 'react';
import {
    BookOpen,
    Layers,
    User,
    Phone,
    CheckCircle2,
    Clock,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, ClassFeePayment, PaymentCardType, SchoolClass } from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';

interface EnrolledClassCard {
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

function getCurrentYM(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shiftYM(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const StudentClassesPage: React.FC = () => {
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [classes, setClasses] = useState<EnrolledClassCard[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchClasses = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<{ billing_month: string; classes: EnrolledClassCard[] }>>(
                '/student/classes',
                { params: { billing_month: billingMonth } }
            );
            setClasses(res.data.data.classes);
        } finally {
            setLoading(false);
        }
    }, [billingMonth]);

    useEffect(() => {
        fetchClasses();
    }, [fetchClasses]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">My Classes</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Details of every class you are enrolled in, delivering teacher, and your monthly fee status.
                    </p>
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

            {loading ? (
                <div className="py-12 text-center text-sm text-slate-400">Loading your enrolled classes...</div>
            ) : classes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                    You are not enrolled in any classes yet.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {classes.map((item) => (
                        <div
                            key={item.enrollment_id}
                            className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="font-bold text-base text-dark-forest">
                                        {item.school_class.name}
                                    </h2>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {item.school_class.grade && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-dark-muted">
                                                <Layers className="w-3.5 h-3.5 text-brand-600" />
                                                {item.school_class.grade.name}
                                            </span>
                                        )}
                                        {item.school_class.subject && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-dark-muted">
                                                <BookOpen className="w-3.5 h-3.5 text-brand-600" />
                                                {item.school_class.subject.name}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                {item.is_paid_for_month ? (
                                    <Badge variant="emerald">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                                    </Badge>
                                ) : (
                                    <Badge variant="amber">
                                        <Clock className="w-3.5 h-3.5" /> Unpaid
                                    </Badge>
                                )}
                            </div>

                            {/* Teacher Card */}
                            <div className="p-3.5 rounded-xl bg-surface-mint/60 border border-brand-100 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-white text-brand-600 flex items-center justify-center border border-brand-200 shrink-0">
                                        <User className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold uppercase text-brand-800">
                                            Delivering Teacher
                                        </div>
                                        <div className="text-sm font-bold text-dark-forest">
                                            {item.school_class.teacher
                                                ? `${item.school_class.teacher.title}. ${item.school_class.teacher.full_name}`
                                                : '—'}
                                        </div>
                                    </div>
                                </div>
                                {item.school_class.teacher?.contact_no && (
                                    <div className="text-xs text-dark-muted inline-flex items-center gap-1">
                                        <Phone className="w-3.5 h-3.5 text-brand-600" />
                                        {item.school_class.teacher.contact_no}
                                    </div>
                                )}
                            </div>

                            {/* Fee Info */}
                            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                    <PaymentTypeBadge type={item.payment_type} />
                                    <span className="font-bold text-dark-forest">
                                        {item.currency} {Number(item.monthly_fee).toLocaleString(undefined, { minimumFractionDigits: 2 })} / month
                                    </span>
                                </div>
                                {item.month_payment?.receipt_no && (
                                    <span className="font-mono text-slate-500">
                                        Receipt: {item.month_payment.receipt_no}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
