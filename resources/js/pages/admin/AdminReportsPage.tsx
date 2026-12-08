import React, { useCallback, useEffect, useState } from 'react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, InstituteAnalyticsReport } from '@/types';
import { InstituteAnalyticsReportView } from '@/components/reports/InstituteAnalyticsReportView';
import { useToast } from '@/components/ui/Toast';

function getCurrentYM(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const AdminReportsPage: React.FC = () => {
    const toast = useToast();
    const initialMonth = getCurrentYM();
    const [billingMonth, setBillingMonth] = useState(initialMonth);
    const [year, setYear] = useState<number>(new Date().getFullYear());
    const [report, setReport] = useState<InstituteAnalyticsReport | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<InstituteAnalyticsReport>>('/admin/reports/income', {
                params: { billing_month: billingMonth, year },
            });
            setReport(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to generate academy income report.'));
        } finally {
            setLoading(false);
        }
    }, [billingMonth, year, toast]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handleMonthChange = (ym: string) => {
        setBillingMonth(ym);
        const y = Number(ym.split('-')[0]);
        if (y && y !== year) setYear(y);
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                    Academy Income &amp; Student Reports
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    Analyze full academy income, class-wise income, teacher-wise income, and class-wise Full / Half / Free Card student counts across current and past months. Download CSV or print official reports anytime.
                </p>
            </div>

            {loading || !report ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                    Loading academy income report...
                </div>
            ) : (
                <InstituteAnalyticsReportView
                    report={report}
                    billingMonth={billingMonth}
                    onChangeBillingMonth={handleMonthChange}
                    year={year}
                    onChangeYear={setYear}
                />
            )}
        </div>
    );
};
