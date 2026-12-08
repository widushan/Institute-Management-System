import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, ClassPaymentType, Institute, SchoolClass, Student, Teacher } from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { Combobox } from '@/components/ui/Combobox';

type DirectoryTab = 'teachers' | 'classes' | 'students' | 'payment_types';

interface GlobalPaymentType extends ClassPaymentType {
    institute?: { id: number; name: string };
}

export const OversightPage: React.FC = () => {
    const [tab, setTab] = useState<DirectoryTab>('teachers');
    const [institutes, setInstitutes] = useState<Institute[]>([]);
    const [instituteFilter, setInstituteFilter] = useState<string | number>('');
    const [search, setSearch] = useState('');
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [students, setStudents] = useState<Student[]>([]);
    const [paymentTypes, setPaymentTypes] = useState<GlobalPaymentType[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<ApiEnvelope<Institute[]>>('/super-admin/institutes', { params: { all: 1 } }).then((res) =>
            setInstitutes(res.data.data)
        );
    }, []);

    const loadData = useCallback(async () => {
        setLoading(true);
        const params = {
            institute_id: instituteFilter || undefined,
            search: search || undefined,
        };
        try {
            if (tab === 'teachers') {
                const res = await api.get<ApiEnvelope<Teacher[]>>('/super-admin/oversight/teachers', { params });
                setTeachers(res.data.data);
            } else if (tab === 'classes') {
                const res = await api.get<ApiEnvelope<SchoolClass[]>>('/super-admin/oversight/classes', { params });
                setClasses(res.data.data);
            } else if (tab === 'students') {
                const res = await api.get<ApiEnvelope<Student[]>>('/super-admin/oversight/students', { params });
                setStudents(res.data.data);
            } else {
                const res = await api.get<ApiEnvelope<GlobalPaymentType[]>>('/super-admin/oversight/payment-types', { params });
                setPaymentTypes(res.data.data);
            }
        } finally {
            setLoading(false);
        }
    }, [tab, instituteFilter, search]);

    useEffect(() => {
        const t = setTimeout(loadData, 200);
        return () => clearTimeout(t);
    }, [loadData]);

    const tabs: { key: DirectoryTab; label: string }[] = [
        { key: 'teachers', label: 'All Teachers' },
        { key: 'classes', label: 'All Classes' },
        { key: 'students', label: 'All Students' },
        { key: 'payment_types', label: 'Class Payment Types' },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                    Global Directory &amp; Oversight
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    Platform-wide visibility into every teacher, class, student, and class payment configuration across all institutes.
                </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                    {tabs.map((t) => (
                        <button
                            key={t.key}
                            onClick={() => setTab(t.key)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                                tab === t.key ? 'bg-dark-forest text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-3 flex-1 max-w-xl">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                            type="text"
                            placeholder="Search records..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>
                    <div className="w-full sm:w-60">
                        <Combobox
                            options={institutes.map((i) => ({ value: i.id, label: i.name }))}
                            value={instituteFilter}
                            onChange={setInstituteFilter}
                            placeholder="All Institutes"
                            clearable
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    {tab === 'teachers' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3.5">Teacher</th>
                                    <th className="px-5 py-3.5">Institute</th>
                                    <th className="px-5 py-3.5">NIC &amp; Contact</th>
                                    <th className="px-5 py-3.5">Grade / Subject</th>
                                    <th className="px-5 py-3.5">Classes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                                ) : teachers.length === 0 ? (
                                    <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">No teachers found.</td></tr>
                                ) : (
                                    teachers.map((t) => (
                                        <tr key={t.id}>
                                            <td className="px-5 py-3.5">
                                                <div className="font-bold text-dark-forest">{t.display_name}</div>
                                                <div className="text-xs text-dark-muted">{t.email}</div>
                                            </td>
                                            <td className="px-5 py-3.5 font-medium text-dark-forest">{t.institute?.name}</td>
                                            <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                <div>{t.nic_no}</div>
                                                <div className="text-slate-400">{t.contact_no}</div>
                                            </td>
                                            <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                {t.grade?.name || '—'} · {t.subject?.name || '—'}
                                            </td>
                                            <td className="px-5 py-3.5"><Badge variant="emerald">{t.school_classes_count ?? 0}</Badge></td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'classes' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3.5">Class Name</th>
                                    <th className="px-5 py-3.5">Institute</th>
                                    <th className="px-5 py-3.5">Teacher</th>
                                    <th className="px-5 py-3.5">Students</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                                ) : classes.length === 0 ? (
                                    <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-400">No classes found.</td></tr>
                                ) : (
                                    classes.map((c) => (
                                        <tr key={c.id}>
                                            <td className="px-5 py-3.5 font-bold text-dark-forest">{c.name}</td>
                                            <td className="px-5 py-3.5 font-medium text-dark-forest">{c.institute?.name}</td>
                                            <td className="px-5 py-3.5 text-dark-muted">
                                                {c.teacher ? `${c.teacher.title}. ${c.teacher.full_name}` : '—'}
                                            </td>
                                            <td className="px-5 py-3.5"><Badge variant="purple">{c.enrollments_count ?? 0}</Badge></td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'students' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3.5">Student</th>
                                    <th className="px-5 py-3.5">Institute</th>
                                    <th className="px-5 py-3.5">Enrollments</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr><td colSpan={3} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                                ) : students.length === 0 ? (
                                    <tr><td colSpan={3} className="px-5 py-10 text-center text-slate-400">No students found.</td></tr>
                                ) : (
                                    students.map((st) => (
                                        <tr key={st.id}>
                                            <td className="px-5 py-3.5">
                                                <div className="font-bold text-dark-forest">{st.full_name}</div>
                                                <div className="text-xs text-dark-muted">{st.email} · {st.contact_no}</div>
                                            </td>
                                            <td className="px-5 py-3.5 font-medium text-dark-forest">{st.institute?.name}</td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {st.enrollments.map((en) => (
                                                        <span key={en.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                                                            <span>{en.school_class?.name}</span>
                                                            <PaymentTypeBadge type={en.payment_type} />
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'payment_types' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3.5">Class Name</th>
                                    <th className="px-5 py-3.5">Institute</th>
                                    <th className="px-5 py-3.5">Full Card</th>
                                    <th className="px-5 py-3.5">Half Card</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                                ) : paymentTypes.length === 0 ? (
                                    <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-400">No class payment types configured yet.</td></tr>
                                ) : (
                                    paymentTypes.map((pt) => (
                                        <tr key={pt.id}>
                                            <td className="px-5 py-3.5 font-bold text-dark-forest">{pt.school_class?.name}</td>
                                            <td className="px-5 py-3.5 font-medium text-dark-forest">{pt.institute?.name}</td>
                                            <td className="px-5 py-3.5">
                                                <Badge variant="emerald">
                                                    {pt.currency} {Number(pt.full_card_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                </Badge>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <Badge variant="amber">
                                                    {pt.currency} {Number(pt.half_card_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};
