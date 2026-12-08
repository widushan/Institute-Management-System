import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, Student } from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { Combobox } from '@/components/ui/Combobox';

interface TeacherClassOpt {
    id: number;
    name: string;
}

export const TeacherStudentsPage: React.FC = () => {
    const [students, setStudents] = useState<Student[]>([]);
    const [classes, setClasses] = useState<TeacherClassOpt[]>([]);
    const [classFilter, setClassFilter] = useState<string | number>('');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<ApiEnvelope<{ classes: TeacherClassOpt[] }>>('/teacher/classes').then((res) =>
            setClasses(res.data.data.classes)
        );
    }, []);

    const fetchStudents = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<Student[]>>('/teacher/students', {
                params: {
                    school_class_id: classFilter || undefined,
                    search: search || undefined,
                },
            });
            setStudents(res.data.data);
        } finally {
            setLoading(false);
        }
    }, [classFilter, search]);

    useEffect(() => {
        const t = setTimeout(fetchStudents, 200);
        return () => clearTimeout(t);
    }, [fetchStudents]);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">My Students</h1>
                <p className="text-sm text-dark-muted mt-1">
                    Students enrolled across the classes you deliver.
                </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search by student name, code, email, contact..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                    />
                </div>
                <Combobox
                    options={classes.map((c) => ({ value: c.id, label: c.name }))}
                    value={classFilter}
                    onChange={setClassFilter}
                    placeholder="Filter by My Class..."
                    clearable
                />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Student</th>
                                <th className="px-5 py-3.5">Contact &amp; Email</th>
                                <th className="px-5 py-3.5">Enrolled in Your Classes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={3} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : students.length === 0 ? (
                                <tr><td colSpan={3} className="px-5 py-12 text-center text-slate-400">No students enrolled yet.</td></tr>
                            ) : (
                                students.map((st) => (
                                    <tr key={st.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                {st.avatar_url ? (
                                                    <img
                                                        src={st.avatar_url}
                                                        alt={st.full_name}
                                                        className="w-9 h-9 rounded-xl object-cover object-top border border-slate-200 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center border border-brand-100 shrink-0">
                                                        {st.full_name.slice(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-bold text-dark-forest">{st.full_name}</div>
                                                    {st.student_code && <Badge variant="slate">{st.student_code}</Badge>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                            <div className="text-dark-forest">{st.email}</div>
                                            <div className="text-slate-400">{st.contact_no}</div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {st.enrollments.map((en) => (
                                                    <span
                                                        key={en.id}
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                                                    >
                                                        <span className="font-semibold text-dark-forest">
                                                            {en.school_class?.name}
                                                        </span>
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
                </div>
            </div>
        </div>
    );
};
