import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Sparkles } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, Grade, SchoolClass, Subject, Teacher } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Combobox } from '@/components/ui/Combobox';
import { useToast } from '@/components/ui/Toast';

function getFirstTwoNameParts(fullName: string): string {
    return fullName.trim().split(/\s+/).slice(0, 2).join(' ');
}

export const ClassesPage: React.FC = () => {
    const toast = useToast();
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [grades, setGrades] = useState<Grade[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolClass | null>(null);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        teacher_id: '' as string | number,
        grade_id: '' as string | number,
        subject_id: '' as string | number,
    });

    const fetchLookups = useCallback(async () => {
        const [tRes, gRes, sRes] = await Promise.all([
            api.get<ApiEnvelope<Teacher[]>>('/admin/teachers'),
            api.get<ApiEnvelope<Grade[]>>('/admin/grades'),
            api.get<ApiEnvelope<Subject[]>>('/admin/subjects'),
        ]);
        setTeachers(tRes.data.data);
        setGrades(gRes.data.data);
        setSubjects(sRes.data.data);
    }, []);

    const fetchClasses = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<SchoolClass[]>>('/admin/classes', {
                params: { search: search || undefined },
            });
            setClasses(res.data.data);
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
        const t = setTimeout(fetchClasses, 200);
        return () => clearTimeout(t);
    }, [fetchClasses]);

    // Auto-generate Class Name: Grade + Subject + Teacher Name (first part and second part)
    const generatedClassName = useMemo(() => {
        const grade = grades.find((g) => String(g.id) === String(form.grade_id));
        const subject = subjects.find((s) => String(s.id) === String(form.subject_id));
        const teacher = teachers.find((t) => String(t.id) === String(form.teacher_id));

        if (!grade || !subject || !teacher) return '';
        const teacherShort = teacher.short_name || getFirstTwoNameParts(teacher.full_name);
        return `${grade.name} - ${subject.name} - ${teacherShort}`;
    }, [form.grade_id, form.subject_id, form.teacher_id, grades, subjects, teachers]);

    const openCreate = () => {
        setEditing(null);
        setForm({ teacher_id: '', grade_id: '', subject_id: '' });
        setModalOpen(true);
    };

    const openEdit = (cls: SchoolClass) => {
        setEditing(cls);
        setForm({
            teacher_id: cls.teacher_id,
            grade_id: cls.grade_id,
            subject_id: cls.subject_id,
        });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.teacher_id || !form.grade_id || !form.subject_id) {
            toast.error('Please select Teacher, Grade, and Subject.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                teacher_id: Number(form.teacher_id),
                grade_id: Number(form.grade_id),
                subject_id: Number(form.subject_id),
            };
            if (editing) {
                await api.put(`/admin/classes/${editing.id}`, payload);
                toast.success('Class updated successfully.');
            } else {
                await api.post('/admin/classes', payload);
                toast.success('Class created successfully.');
            }
            setModalOpen(false);
            fetchClasses();
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (cls: SchoolClass) => {
        if (!confirm(`Delete class "${cls.name}"?`)) return;
        try {
            await api.delete(`/admin/classes/${cls.id}`);
            toast.success('Class deleted.');
            fetchClasses();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">Classes</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Create classes by selecting Teacher, Grade, and Subject. Class names are auto-generated consistently.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Class</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search classes..."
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
                                <th className="px-5 py-3.5">Class Name (Auto-Generated)</th>
                                <th className="px-5 py-3.5">Teacher</th>
                                <th className="px-5 py-3.5">Grade</th>
                                <th className="px-5 py-3.5">Subject</th>
                                <th className="px-5 py-3.5">Enrolled Students</th>
                                <th className="px-5 py-3.5">Fees</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : classes.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                                        No classes added yet. Click "+ Add Class" to create one.
                                    </td>
                                </tr>
                            ) : (
                                classes.map((cls) => (
                                    <tr key={cls.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5 font-bold text-dark-forest">{cls.name}</td>
                                        <td className="px-5 py-3.5 text-dark-muted">
                                            {cls.teacher ? `${cls.teacher.title}. ${cls.teacher.full_name}` : '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant="slate">{cls.grade?.name || '—'}</Badge>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant="blue">{cls.subject?.name || '—'}</Badge>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant="purple">{cls.enrollments_count ?? 0} Students</Badge>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {cls.payment_type ? (
                                                <Badge variant="emerald">
                                                    Full: {cls.payment_type.currency}{' '}
                                                    {Number(cls.payment_type.full_card_amount).toLocaleString()}
                                                </Badge>
                                            ) : (
                                                <Badge variant="amber">Not Set</Badge>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex gap-2">
                                                <button
                                                    onClick={() => openEdit(cls)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(cls)}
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
                title={editing ? 'Edit Class' : 'Add New Class'}
                subtitle="Type to search Teacher, Grade, and Subject. Class Name is automatically generated."
                size="md"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Select Teacher Name *</label>
                        <Combobox
                            options={teachers.map((t) => ({
                                value: t.id,
                                label: t.display_name,
                                sublabel: `${t.nic_no}${t.subject ? ` · ${t.subject.name}` : ''}`,
                            }))}
                            value={form.teacher_id}
                            onChange={(val) => setForm({ ...form, teacher_id: val })}
                            placeholder="Type teacher name to search..."
                            searchPlaceholder="Search teacher..."
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Select Grade *</label>
                        <Combobox
                            options={grades.map((g) => ({ value: g.id, label: g.name }))}
                            value={form.grade_id}
                            onChange={(val) => setForm({ ...form, grade_id: val })}
                            placeholder="Type grade to search..."
                            searchPlaceholder="Search grade..."
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Select Subject *</label>
                        <Combobox
                            options={subjects.map((s) => ({
                                value: s.id,
                                label: s.name,
                                sublabel: s.code || undefined,
                            }))}
                            value={form.subject_id}
                            onChange={(val) => setForm({ ...form, subject_id: val })}
                            placeholder="Type subject to search..."
                            searchPlaceholder="Search subject..."
                        />
                    </div>

                    {/* Auto-Generated Class Name Preview */}
                    <div className="p-4 rounded-2xl bg-surface-mint/70 border border-brand-200/80 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-700">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Auto-Generated Class Name</span>
                        </div>
                        <input
                            type="text"
                            readOnly
                            value={generatedClassName || 'Select Teacher, Grade & Subject above...'}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-brand-200 text-sm font-bold text-dark-forest focus:outline-none"
                        />
                        <p className="text-[11px] text-dark-muted">
                            Format: Grade + Subject + Teacher Name (first &amp; second part)
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !generatedClassName}
                            className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                        >
                            {saving ? 'Saving...' : editing ? 'Update Class' : 'Create Class'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
