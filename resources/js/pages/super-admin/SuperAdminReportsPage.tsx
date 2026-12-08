import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, Institute, InstituteAnalyticsReport } from '@/types';
import { Combobox } from '@/components/ui/Combobox';
import { InstituteAnalyticsReportView } from '@/components/reports/InstituteAnalyticsReportView';
import { useToast } from '@/components/ui/Toast';

function getCurrentYM(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const SuperAdminReportsPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const toast = useToast();

    const initialMonth = searchParams.get('month') || getCurrentYM();
    const [institutes, setInstitutes] = useState<Institute[]>([]);
    const [selectedInstituteId, setSelectedInstituteId] = useState<string | number>(
        searchParams.get('instituteId') ? Number(searchParams.get('instituteId')) : ''
    );
    const [billingMonth, setBillingMonth] = useState(initialMonth);
    const [year, setYear] = useState<number>(Number(initialMonth.split('-')[0]) || new Date().getFullYear());
    const [report, setReport] = useState<InstituteAnalyticsReport | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        api.get<ApiEnvelope<Institute[]>>('/super-admin/institutes', { params: { all: 1 } }).then((res) => {
            const list = res.data.data;
            setInstitutes(list);
            if (!selectedInstituteId && list.length > 0) {
                setSelectedInstituteId(list[0].id);
            }
        });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const fetchReport = useCallback(async () => {
        if (!selectedInstituteId) {
            setReport(null);
            return;
        }
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<InstituteAnalyticsReport>>(
                '/super-admin/reports/institute-analytics',
                {
                    params: {
                        institute_id: selectedInstituteId,
                        billing_month: billingMonth,
                        year,
                    },
                }
            );
            setReport(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load institute analytics report.'));
        } finally {
            setLoading(false);
        }
    }, [selectedInstituteId, billingMonth, year, toast]);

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
                    Institute-Wise Income &amp; Analytics Reports
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    Select any registered institute to view academy class/teacher/student counts (Full, Half, Free Cards), current &amp; past monthly income, class-wise &amp; teacher-wise revenue, and download or print official reports.
                </p>
            </div>

            {/* Institute Selector */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-2.5 shrink-0">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                        <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-dark-forest">
                            Select Institute
                        </div>
                        <div className="text-[11px] text-dark-muted">Scope report to a specific academy</div>
                    </div>
                </div>
                <div className="flex-1 max-w-md">
                    <Combobox
                        options={institutes.map((i) => ({
                            value: i.id,
                            label: i.name,
                            sublabel: `${i.category}${i.district ? ` · ${i.district}` : ''}`,
                        }))}
                        value={selectedInstituteId}
                        onChange={(val) => setSelectedInstituteId(val)}
                        placeholder="Search & select institute..."
                        searchPlaceholder="Type institute name..."
                    />
                </div>
            </div>

            {!selectedInstituteId ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                    Select an institute above to generate its financial and enrollment report.
                </div>
            ) : loading || !report ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-400">
                    Generating institute analytics report...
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
