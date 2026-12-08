import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, Subject, Teacher } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Combobox } from '@/components/ui/Combobox';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

interface DuplicateCheckResult {
    exists: boolean;
    field: 'nic_no' | 'email';
    existing_teacher_name?: string;
    message?: string;
}

export const TeachersPage: React.FC = () => {
    const toast = useToast();
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Teacher | null>(null);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        title: 'Mr' as 'Mr' | 'Mrs' | 'Miss',
        full_name: '',
        nic_no: '',
        contact_no: '',
        email: '',
        password: '',
        subject_id: '' as string | number,
    });

    // Live onBlur duplicate warnings
    const [nicConflict, setNicConflict] = useState<string | null>(null);
    const [nicCheckedOk, setNicCheckedOk] = useState(false);
    const [emailConflict, setEmailConflict] = useState<string | null>(null);
    const [emailCheckedOk, setEmailCheckedOk] = useState(false);

    const fetchLookups = useCallback(async () => {
        const sRes = await api.get<ApiEnvelope<Subject[]>>('/admin/subjects');
        setSubjects(sRes.data.data);
    }, []);

    const fetchTeachers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<Teacher[]>>('/admin/teachers', {
                params: { search: search || undefined },
            });
            setTeachers(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    }, [search, toast]);

    useEffect(() => {
        fetchLookups();
    }, [fetchLookups]);

    useEffect(() => {
        const t = setTimeout(fetchTeachers, 200);
        return () => clearTimeout(t);
    }, [fetchTeachers]);

    const resetConflicts = () => {
        setNicConflict(null);
        setNicCheckedOk(false);
        setEmailConflict(null);
        setEmailCheckedOk(false);
    };

    const openCreate = () => {
        setEditing(null);
        setForm({
            title: 'Mr',
            full_name: '',
            nic_no: '',
            contact_no: '',
            email: '',
            password: '',
            subject_id: '',
        });
        resetConflicts();
        setModalOpen(true);
    };

    const openEdit = (t: Teacher) => {
        setEditing(t);
        setForm({
            title: t.title,
            full_name: t.full_name,
            nic_no: t.nic_no,
            contact_no: t.contact_no,
            email: t.email,
            password: '',
            subject_id: t.subject_id || '',
        });
        resetConflicts();
        setModalOpen(true);
    };

    const checkNicDuplicate = async () => {
        const nic = form.nic_no.trim();
        if (!nic) {
            setNicConflict(null);
            setNicCheckedOk(false);
            return;
        }
        try {
            const res = await api.get<ApiEnvelope<DuplicateCheckResult>>('/admin/teachers/check-duplicate', {
                params: { nic_no: nic, exclude_id: editing?.id || undefined },
            });
            if (res.data.data.exists) {
                setNicConflict(res.data.data.message || `NIC already exists for ${res.data.data.existing_teacher_name}`);
                setNicCheckedOk(false);
            } else {
                setNicConflict(null);
                setNicCheckedOk(true);
            }
        } catch {
            // ignore transient blur check failure
        }
    };

    const checkEmailDuplicate = async () => {
        const email = form.email.trim();
        if (!email || !email.includes('@')) {
            setEmailConflict(null);
            setEmailCheckedOk(false);
            return;
        }
        try {
            const res = await api.get<ApiEnvelope<DuplicateCheckResult>>('/admin/teachers/check-duplicate', {
                params: { email, exclude_id: editing?.id || undefined },
            });
            if (res.data.data.exists) {
                setEmailConflict(res.data.data.message || `Email already exists for ${res.data.data.existing_teacher_name}`);
                setEmailCheckedOk(false);
            } else {
                setEmailConflict(null);
                setEmailCheckedOk(true);
            }
        } catch {
            // ignore transient blur check failure
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (nicConflict || emailConflict) {
            toast.error('Please resolve the duplicate NIC No or Email conflict before saving.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                title: form.title,
                full_name: form.full_name,
                nic_no: form.nic_no,
                contact_no: form.contact_no,
                email: form.email,
                password: form.password || undefined,
                subject_id: form.subject_id ? Number(form.subject_id) : null,
            };
            if (editing) {
                await api.put(`/admin/teachers/${editing.id}`, payload);
                toast.success('Teacher updated successfully.');
            } else {
                await api.post('/admin/teachers', payload);
                toast.success('Teacher registered successfully.');
            }
            setModalOpen(false);
            fetchTeachers();
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (t: Teacher) => {
        if (!confirm(`Delete teacher "${t.display_name}" and their login account?`)) return;
        try {
            await api.delete(`/admin/teachers/${t.id}`);
            toast.success('Teacher deleted.');
            fetchTeachers();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">Teachers</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Add and manage teachers in your institute. Duplicate NIC numbers and emails are checked automatically.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Teacher</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search teachers by name, NIC, email, contact..."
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
                                <th className="px-5 py-3.5">Teacher Name</th>
                                <th className="px-5 py-3.5">NIC No</th>
                                <th className="px-5 py-3.5">Contact & Email</th>
                                <th className="px-5 py-3.5">Subject</th>
                                <th className="px-5 py-3.5">Classes</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : teachers.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                                        No teachers added yet. Click "+ Add Teacher" to register your first teacher.
                                    </td>
                                </tr>
                            ) : (
                                teachers.map((t) => (
                                    <tr key={t.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5 font-bold text-dark-forest">{t.display_name}</td>
                                        <td className="px-5 py-3.5 font-mono text-xs text-dark-muted">{t.nic_no}</td>
                                        <td className="px-5 py-3.5">
                                            <div className="text-dark-forest">{t.email}</div>
                                            <div className="text-xs text-slate-400">{t.contact_no}</div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {t.subject ? (
                                                <Badge variant="blue">{t.subject.name}</Badge>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant="emerald">{t.school_classes_count ?? 0} Classes</Badge>
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex gap-2">
                                                <button
                                                    onClick={() => openEdit(t)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(t)}
                                                    className="p-2 rounded-xl border border-red-100 text-red-500 hover:bg-red-50 cursor-pointer"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Teacher' : 'Add New Teacher'}
                subtitle="Enter teacher credentials and academic assignment. NIC No and Email are validated instantly on field exit."
                size="lg"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Title *</label>
                            <select
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value as 'Mr' | 'Mrs' | 'Miss' })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-500"
                            >
                                <option value="Mr">Mr</option>
                                <option value="Mrs">Mrs</option>
                                <option value="Miss">Miss</option>
                            </select>
                        </div>
                        <div className="sm:col-span-3">
                            <label className="block text-xs font-bold text-dark-forest mb-1">Teacher Full Name *</label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Kamal Perera Silva"
                                value={form.full_name}
                                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* NIC No with instant onBlur duplicate check */}
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">NIC No *</label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. 199012345678 or 901234567V"
                                value={form.nic_no}
                                onChange={(e) => {
                                    setForm({ ...form, nic_no: e.target.value });
                                    setNicConflict(null);
                                    setNicCheckedOk(false);
                                }}
                                onBlur={checkNicDuplicate}
                                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                                    nicConflict
                                        ? 'border-red-400 bg-red-50/40 ring-2 ring-red-100'
                                        : 'border-slate-200 focus:border-brand-500'
                                }`}
                            />
                            {nicConflict && (
                                <div className="mt-1.5 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 font-medium">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{nicConflict}</span>
                                </div>
                            )}
                            {nicCheckedOk && !nicConflict && (
                                <div className="mt-1 text-[11px] text-brand-600 flex items-center gap-1 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> NIC available in this institute
                                </div>
                            )}
                        </div>

                        {/* Contact No */}
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Contact No *</label>
                            <input
                                type="text"
                                required
                                placeholder="+94 77 123 4567"
                                value={form.contact_no}
                                onChange={(e) => setForm({ ...form, contact_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Email with instant onBlur duplicate check */}
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Login Email *</label>
                            <input
                                type="email"
                                required
                                placeholder="teacher@institute.com"
                                value={form.email}
                                onChange={(e) => {
                                    setForm({ ...form, email: e.target.value });
                                    setEmailConflict(null);
                                    setEmailCheckedOk(false);
                                }}
                                onBlur={checkEmailDuplicate}
                                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                                    emailConflict
                                        ? 'border-red-400 bg-red-50/40 ring-2 ring-red-100'
                                        : 'border-slate-200 focus:border-brand-500'
                                }`}
                            />
                            {emailConflict && (
                                <div className="mt-1.5 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 font-medium">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{emailConflict}</span>
                                </div>
                            )}
                            {emailCheckedOk && !emailConflict && (
                                <div className="mt-1 text-[11px] text-brand-600 flex items-center gap-1 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Email available
                                </div>
                            )}
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">
                                Password {editing ? '(optional)' : '* (min 8 chars)'}
                            </label>
                            <PasswordInput
                                required={!editing}
                                minLength={8}
                                placeholder="••••••••"
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                className="w-full py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Subject</label>
                        <Combobox
                            options={subjects.map((s) => ({
                                value: s.id,
                                label: s.name,
                                sublabel: s.code || undefined,
                            }))}
                            value={form.subject_id}
                            onChange={(val) => setForm({ ...form, subject_id: val })}
                            placeholder="Search & select subject..."
                            clearable
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !!nicConflict || !!emailConflict}
                            className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                        >
                            {saving ? 'Saving...' : editing ? 'Update Teacher' : 'Add Teacher'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
