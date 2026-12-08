import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, ClassPaymentType } from '@/types';
import { Badge } from '@/components/ui/Badge';

interface TeacherClassCard {
    id: number;
    name: string;
    is_active: boolean;
    grade?: { id: number; name: string } | null;
    subject?: { id: number; name: string } | null;
    payment_type?: ClassPaymentType | null;
    enrollments_count: number;
    paid_count: number;
    unpaid_count: number;
    collected_amount: string;
    pending_amount: string;
    currency: string;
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

export const TeacherClassesPage: React.FC = () => {
    const [billingMonth, setBillingMonth] = useState(getCurrentYM());
    const [classes, setClasses] = useState<TeacherClassCard[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchClasses = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<{ billing_month: string; classes: TeacherClassCard[] }>>(
                '/teacher/classes',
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
                        All classes assigned to you with student enrollment counts and monthly fee status.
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
                <div className="py-12 text-center text-sm text-slate-400">Loading your classes...</div>
            ) : classes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                    No classes have been assigned to you yet.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {classes.map((cls) => {
                        const rate =
                            cls.enrollments_count > 0
                                ? Math.round((cls.paid_count / cls.enrollments_count) * 100)
                                : 0;
                        return (
                            <div
                                key={cls.id}
                                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between gap-5"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="font-bold text-base text-dark-forest leading-snug">
                                            {cls.name}
                                        </h2>
                                        <Badge variant={cls.is_active ? 'emerald' : 'slate'}>
                                            {cls.is_active ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </div>

                                    <div className="flex flex-wrap gap-2 text-xs text-dark-muted">
                                        {cls.grade && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">
                                                <Layers className="w-3.5 h-3.5 text-brand-600" />
                                                {cls.grade.name}
                                            </span>
                                        )}
                                        {cls.subject && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">
                                                <BookOpen className="w-3.5 h-3.5 text-brand-600" />
                                                {cls.subject.name}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-100 text-purple-700 font-semibold">
                                            <Users className="w-3.5 h-3.5" />
                                            {cls.enrollments_count} Students
                                        </span>
                                    </div>

                                    {/* Monthly Fee Progress */}
                                    <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-dark-muted">
                                                Fee Status ({billingMonth})
                                            </span>
                                            <span className="font-bold text-dark-forest">{rate}%</span>
                                        </div>
                                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                                            <div
                                                className="h-full bg-brand-500 rounded-full"
                                                style={{ width: `${rate}%` }}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="text-brand-700 font-semibold">
                                                Paid: {cls.paid_count} ({cls.currency} {Number(cls.collected_amount).toLocaleString()})
                                            </span>
                                            <span className="text-amber-700 font-semibold">
                                                Unpaid: {cls.unpaid_count}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <Link
                                    to={`/teacher/classes/${cls.id}`}
                                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-dark-forest hover:bg-brand-900 text-white text-xs font-bold transition-colors"
                                >
                                    <span>View Students &amp; Payment Status</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
