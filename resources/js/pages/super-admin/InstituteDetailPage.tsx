import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Plus } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import {
    ApiEnvelope,
    ClassPaymentType,
    Grade,
    Institute,
    SchoolClass,
    StaffUser,
    Student,
    Subject,
    Teacher,
} from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

interface OverviewPayload {
    institute: Institute;
    admins: StaffUser[];
    admin_assistants: StaffUser[];
    subjects: Subject[];
    grades: Grade[];
    teachers: Teacher[];
    classes: SchoolClass[];
    students: Student[];
    payment_types: ClassPaymentType[];
}

type TabKey =
    | 'admins'
    | 'admin_assistants'
    | 'subjects'
    | 'grades'
    | 'teachers'
    | 'classes'
    | 'students'
    | 'payment_types';

export const InstituteDetailPage: React.FC = () => {
    const { id } = useParams();
    const toast = useToast();
    const [data, setData] = useState<OverviewPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<TabKey>('admins');
    const [staffModalOpen, setStaffModalOpen] = useState(false);
    const [staffForm, setStaffForm] = useState({
        role: 'admin' as 'admin' | 'admin_assistant',
        name: '',
        email: '',
        password: '',
        nic_no: '',
        contact_no: '',
    });
    const [saving, setSaving] = useState(false);

    const fetchOverview = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<OverviewPayload>>(`/super-admin/institutes/${id}/overview`);
            setData(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load institute workspace overview.'));
        } finally {
            setLoading(false);
        }
    }, [id, toast]);

    useEffect(() => {
        fetchOverview();
    }, [fetchOverview]);

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!id) return;
        setSaving(true);
        try {
            await api.post('/super-admin/staff', {
                institute_id: Number(id),
                ...staffForm,
            });
            toast.success(`${staffForm.role === 'admin' ? 'Admin' : 'Admin Assistant'} created successfully!`);
            setStaffModalOpen(false);
            setStaffForm({ role: 'admin', name: '', email: '', password: '', nic_no: '', contact_no: '' });
            fetchOverview();
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    if (loading || !data) {
        return <div className="py-16 text-center text-sm text-dark-muted">Loading institute workspace...</div>;
    }

    const { institute } = data;

    const tabs: { key: TabKey; label: string; count: number }[] = [
        { key: 'admins', label: 'Admins', count: data.admins.length },
        { key: 'admin_assistants', label: 'Admin-Assistants', count: data.admin_assistants.length },
        { key: 'subjects', label: 'Subjects', count: data.subjects.length },
        { key: 'grades', label: 'Grades', count: data.grades.length },
        { key: 'teachers', label: 'Teachers', count: data.teachers.length },
        { key: 'classes', label: 'Classes', count: data.classes.length },
        { key: 'students', label: 'Students', count: data.students.length },
        { key: 'payment_types', label: 'Payment Types', count: data.payment_types.length },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link
                        to="/super-admin/institutes"
                        className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-dark-forest"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div className="flex items-center gap-3">
                        {institute.logo_url ? (
                            <img
                                src={institute.logo_url}
                                alt={institute.name}
                                className="w-12 h-12 rounded-2xl object-contain border border-slate-200 bg-white p-1"
                            />
                        ) : (
                            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                                <Building2 className="w-6 h-6" />
                            </div>
                        )}
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="font-serif text-2xl font-bold text-dark-forest">{institute.name}</h1>
                                <Badge variant={institute.status === 'active' ? 'emerald' : 'slate'}>
                                    {institute.status}
                                </Badge>
                            </div>
                            <p className="text-xs text-dark-muted">
                                {institute.category} · {institute.district || 'N/A'} · Owner: {institute.owner_name} ({institute.owner_email})
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    onClick={() => setStaffModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Admin / Assistant</span>
                </button>
            </div>

            {/* Tab Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-2 flex flex-wrap gap-1.5">
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        onClick={() => setTab(t.key)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
                            tab === t.key
                                ? 'bg-dark-forest text-white'
                                : 'text-dark-muted hover:bg-slate-100'
                        }`}
                    >
                        <span>{t.label}</span>
                        <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                tab === t.key ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                        >
                            {t.count}
                        </span>
                    </button>
                ))}
            </div>

            {/* Tab Panels */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    {(tab === 'admins' || tab === 'admin_assistants') && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Name</th>
                                    <th className="px-5 py-3">Email</th>
                                    <th className="px-5 py-3">NIC No</th>
                                    <th className="px-5 py-3">Contact</th>
                                    <th className="px-5 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {(tab === 'admins' ? data.admins : data.admin_assistants).map((u) => (
                                    <tr key={u.id}>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">{u.name}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{u.email}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{u.nic_no || '—'}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{u.contact_no || '—'}</td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant={u.is_active ? 'emerald' : 'red'}>
                                                {u.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </td>
                                    </tr>
                                ))}
                                {(tab === 'admins' ? data.admins : data.admin_assistants).length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                                            No accounts created yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'subjects' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Subject Name</th>
                                    <th className="px-5 py-3">Code</th>
                                    <th className="px-5 py-3">Description</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.subjects.map((s) => (
                                    <tr key={s.id}>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">{s.name}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{s.code || '—'}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{s.description || '—'}</td>
                                    </tr>
                                ))}
                                {data.subjects.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-400">No subjects added yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'grades' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Grade Name</th>
                                    <th className="px-5 py-3">Order</th>
                                    <th className="px-5 py-3">Description</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.grades.map((g) => (
                                    <tr key={g.id}>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">{g.name}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{g.level_order}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{g.description || '—'}</td>
                                    </tr>
                                ))}
                                {data.grades.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-400">No grades added yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'teachers' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Teacher</th>
                                    <th className="px-5 py-3">NIC No</th>
                                    <th className="px-5 py-3">Email & Contact</th>
                                    <th className="px-5 py-3">Grade / Subject</th>
                                    <th className="px-5 py-3">Classes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.teachers.map((t) => (
                                    <tr key={t.id}>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">{t.display_name}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">{t.nic_no}</td>
                                        <td className="px-5 py-3.5">
                                            <div className="text-dark-forest">{t.email}</div>
                                            <div className="text-xs text-slate-400">{t.contact_no}</div>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                            {t.grade?.name || '—'} · {t.subject?.name || '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant="emerald">{t.school_classes_count ?? 0}</Badge>
                                        </td>
                                    </tr>
                                ))}
                                {data.teachers.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-10 text-center text-slate-400">No teachers added yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'classes' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Class Name</th>
                                    <th className="px-5 py-3">Teacher</th>
                                    <th className="px-5 py-3">Grade & Subject</th>
                                    <th className="px-5 py-3">Enrolled Students</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.classes.map((c) => (
                                    <tr key={c.id}>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">{c.name}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">
                                            {c.teacher ? `${c.teacher.title}. ${c.teacher.full_name}` : '—'}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                            {c.grade?.name} · {c.subject?.name}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant="purple">{c.enrollments_count ?? 0} students</Badge>
                                        </td>
                                    </tr>
                                ))}
                                {data.classes.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-5 py-10 text-center text-slate-400">No classes created yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'students' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Student</th>
                                    <th className="px-5 py-3">Contact & Email</th>
                                    <th className="px-5 py-3">Enrolled Classes & Payment Type</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.students.map((st) => (
                                    <tr key={st.id}>
                                        <td className="px-5 py-3.5">
                                            <div className="font-semibold text-dark-forest">{st.full_name}</div>
                                            <div className="text-xs text-slate-400">
                                                {st.student_code} {st.nic_no ? `· NIC: ${st.nic_no}` : ''}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="text-dark-forest">{st.email}</div>
                                            <div className="text-xs text-slate-400">{st.contact_no}</div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {st.enrollments.map((en) => (
                                                    <div
                                                        key={en.id}
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                                                    >
                                                        <span className="font-medium text-dark-forest">
                                                            {en.school_class?.name}
                                                        </span>
                                                        <PaymentTypeBadge type={en.payment_type} />
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {data.students.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-400">No students enrolled yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'payment_types' && (
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                    <th className="px-5 py-3">Class</th>
                                    <th className="px-5 py-3">Full Card</th>
                                    <th className="px-5 py-3">Half Card</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.payment_types.map((pt) => (
                                    <tr key={pt.id}>
                                        <td className="px-5 py-3.5 font-semibold text-dark-forest">
                                            {pt.school_class?.name}
                                        </td>
                                        <td className="px-5 py-3.5 font-semibold text-brand-700">
                                            {pt.currency} {Number(pt.full_card_amount).toLocaleString()}
                                        </td>
                                        <td className="px-5 py-3.5 font-semibold text-amber-700">
                                            {pt.currency} {Number(pt.half_card_amount).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                                {data.payment_types.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-400">
                                            No class payment types configured yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Quick Add Staff Modal */}
            <Modal
                open={staffModalOpen}
                onClose={() => setStaffModalOpen(false)}
                title={`Add Staff to ${institute.name}`}
                subtitle="Create login credentials for a new Institute Admin or Admin-Assistant."
                size="md"
            >
                <form onSubmit={handleAddStaff} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Role *</label>
                        <select
                            value={staffForm.role}
                            onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as 'admin' | 'admin_assistant' })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                        >
                            <option value="admin">Institute Admin</option>
                            <option value="admin_assistant">Admin-Assistant</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Full Name *</label>
                        <input
                            type="text"
                            required
                            value={staffForm.name}
                            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">NIC No</label>
                            <input
                                type="text"
                                value={staffForm.nic_no}
                                onChange={(e) => setStaffForm({ ...staffForm, nic_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Contact No</label>
                            <input
                                type="text"
                                value={staffForm.contact_no}
                                onChange={(e) => setStaffForm({ ...staffForm, contact_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Login Email *</label>
                        <input
                            type="email"
                            required
                            value={staffForm.email}
                            onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Password * (min 8 chars)</label>
                        <PasswordInput
                            required
                            minLength={8}
                            value={staffForm.password}
                            onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                            className="w-full py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => setStaffModalOpen(false)}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold cursor-pointer"
                        >
                            {saving ? 'Creating...' : 'Create Credentials'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
