import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, Subject } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const SubjectsPage: React.FC = () => {
    const toast = useToast();
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Subject | null>(null);
    const [form, setForm] = useState({ name: '', code: '', description: '' });
    const [saving, setSaving] = useState(false);

    const fetchSubjects = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<Subject[]>>('/admin/subjects', {
                params: { search: search || undefined },
            });
            setSubjects(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    }, [search, toast]);

    useEffect(() => {
        const t = setTimeout(fetchSubjects, 200);
        return () => clearTimeout(t);
    }, [fetchSubjects]);

    const openCreate = () => {
        setEditing(null);
        setForm({ name: '', code: '', description: '' });
        setModalOpen(true);
    };

    const openEdit = (item: Subject) => {
        setEditing(item);
        setForm({ name: item.name, code: item.code || '', description: item.description || '' });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editing) {
                await api.put(`/admin/subjects/${editing.id}`, form);
                toast.success('Subject updated.');
            } else {
                await api.post('/admin/subjects', form);
                toast.success('Subject added successfully.');
            }
            setModalOpen(false);
            fetchSubjects();
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: Subject) => {
        if (!confirm(`Delete subject "${item.name}"?`)) return;
        try {
            await api.delete(`/admin/subjects/${item.id}`);
            toast.success('Subject deleted.');
            fetchSubjects();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">Subjects</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Manage the academic subjects taught at your institute.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Subject</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search subjects..."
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
                                <th className="px-5 py-3.5">Subject Name</th>
                                <th className="px-5 py-3.5">Code</th>
                                <th className="px-5 py-3.5">Description</th>
                                <th className="px-5 py-3.5">Teachers / Classes</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : subjects.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                                        No subjects added yet. Click "+ Add Subject" to create one.
                                    </td>
                                </tr>
                            ) : (
                                subjects.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5 font-bold text-dark-forest">{s.name}</td>
                                        <td className="px-5 py-3.5">
                                            {s.code ? <Badge variant="slate">{s.code}</Badge> : '—'}
                                        </td>
                                        <td className="px-5 py-3.5 text-dark-muted max-w-md truncate">
                                            {s.description || '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex gap-1.5">
                                                <Badge variant="blue">{s.teachers_count ?? 0} Teachers</Badge>
                                                <Badge variant="emerald">{s.school_classes_count ?? 0} Classes</Badge>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex gap-2">
                                                <button
                                                    onClick={() => openEdit(s)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(s)}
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
                title={editing ? 'Edit Subject' : 'Add New Subject'}
                size="md"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Subject Name *</label>
                        <input
                            type="text"
                            required
                            placeholder="e.g. Combined Mathematics, Physics, Science"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Subject Code (Optional)</label>
                        <input
                            type="text"
                            placeholder="e.g. MATH, PHY, SCI"
                            value={form.code}
                            onChange={(e) => setForm({ ...form, code: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Description (Optional)</label>
                        <textarea
                            rows={2}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold cursor-pointer"
                        >
                            {saving ? 'Saving...' : editing ? 'Update Subject' : 'Add Subject'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
