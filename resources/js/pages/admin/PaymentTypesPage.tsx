import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Lock } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, ClassPaymentType, SchoolClass } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Combobox } from '@/components/ui/Combobox';
import { useToast } from '@/components/ui/Toast';

export const PaymentTypesPage: React.FC = () => {
    const toast = useToast();
    const [items, setItems] = useState<ClassPaymentType[]>([]);
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<ClassPaymentType | null>(null);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        school_class_id: '' as string | number,
        full_card_amount: '',
        half_card_amount: '',
        currency: 'LKR',
    });

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [ptRes, clsRes] = await Promise.all([
                api.get<ApiEnvelope<ClassPaymentType[]>>('/admin/payment-types', {
                    params: { search: search || undefined },
                }),
                api.get<ApiEnvelope<SchoolClass[]>>('/admin/classes'),
            ]);
            setItems(ptRes.data.data);
            setClasses(clsRes.data.data);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    }, [search, toast]);

    useEffect(() => {
        const t = setTimeout(fetchAll, 200);
        return () => clearTimeout(t);
    }, [fetchAll]);

    const configuredClassIds = new Set(items.map((i) => i.school_class_id));

    const openCreate = () => {
        setEditing(null);
        setForm({ school_class_id: '', full_card_amount: '', half_card_amount: '', currency: 'LKR' });
        setModalOpen(true);
    };

    const openEdit = (item: ClassPaymentType) => {
        setEditing(item);
        setForm({
            school_class_id: item.school_class_id,
            full_card_amount: String(item.full_card_amount),
            half_card_amount: String(item.half_card_amount),
            currency: item.currency || 'LKR',
        });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing && !form.school_class_id) {
            toast.error('Please select a class.');
            return;
        }
        setSaving(true);
        try {
            if (editing) {
                await api.put(`/admin/payment-types/${editing.id}`, {
                    full_card_amount: Number(form.full_card_amount),
                    half_card_amount: Number(form.half_card_amount),
                    currency: form.currency,
                });
                toast.success('Class payment types updated.');
            } else {
                await api.post('/admin/payment-types', {
                    school_class_id: Number(form.school_class_id),
                    full_card_amount: Number(form.full_card_amount),
                    half_card_amount: Number(form.half_card_amount),
                    currency: form.currency,
                });
                toast.success('Class payment types saved successfully.');
            }
            setModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: ClassPaymentType) => {
        if (!confirm(`Delete payment type configuration for "${item.school_class?.name}"?`)) return;
        try {
            await api.delete(`/admin/payment-types/${item.id}`);
            toast.success('Payment type configuration deleted.');
            fetchAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        Class Payment Types
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Set Full Card and Half Card fee amounts per class. Free Card is fixed at 0.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Class Payment Types</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search by class name..."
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
                                <th className="px-5 py-3.5">Class Name</th>
                                <th className="px-5 py-3.5">Teacher</th>
                                <th className="px-5 py-3.5">Full Card</th>
                                <th className="px-5 py-3.5">Half Card</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                                        No class payment types configured yet. Click "+ Add Class Payment Types" to configure fees.
                                    </td>
                                </tr>
                            ) : (
                                items.map((pt) => (
                                    <tr key={pt.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{pt.school_class?.name}</div>
                                            <div className="text-xs text-slate-400">
                                                {pt.school_class?.grade?.name} · {pt.school_class?.subject?.name}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-dark-muted">
                                            {pt.school_class?.teacher
                                                ? `${pt.school_class.teacher.title}. ${pt.school_class.teacher.full_name}`
                                                : '—'}
                                        </td>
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
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex gap-2">
                                                <button
                                                    onClick={() => openEdit(pt)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(pt)}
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
                title={editing ? 'Edit Class Payment Types' : 'Add Class Payment Types'}
                subtitle="Configure Full Card and Half Card fee amounts. Free Card is always 0."
                size="md"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Select Class *</label>
                        {editing ? (
                            <input
                                type="text"
                                readOnly
                                value={editing.school_class?.name || ''}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-dark-forest"
                            />
                        ) : (
                            <Combobox
                                options={classes.map((c) => ({
                                    value: c.id,
                                    label: c.name,
                                    sublabel: configuredClassIds.has(c.id) ? 'Already configured' : undefined,
                                    disabled: configuredClassIds.has(c.id),
                                }))}
                                value={form.school_class_id}
                                onChange={(val) => setForm({ ...form, school_class_id: val })}
                                placeholder="Search & select class..."
                            />
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">
                                Full Card Amount ({form.currency}) *
                            </label>
                            <input
                                type="number"
                                required
                                min={0}
                                step="0.01"
                                placeholder="e.g. 3000"
                                value={form.full_card_amount}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setForm((prev) => ({
                                        ...prev,
                                        full_card_amount: val,
                                        half_card_amount:
                                            !editing && prev.half_card_amount === '' && val
                                                ? String(Number(val) / 2)
                                                : prev.half_card_amount,
                                    }));
                                }}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">
                                Half Card Amount ({form.currency}) *
                            </label>
                            <input
                                type="number"
                                required
                                min={0}
                                step="0.01"
                                placeholder="e.g. 1500"
                                value={form.half_card_amount}
                                onChange={(e) => setForm({ ...form, half_card_amount: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">
                            Free Card Amount ({form.currency})
                        </label>
                        <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                            <input
                                type="text"
                                readOnly
                                value="0.00 (Fixed — Free Card is always 0)"
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500"
                            />
                        </div>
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
                            disabled={saving}
                            className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                        >
                            {saving ? 'Saving...' : editing ? 'Update Payment Types' : 'Save Payment Types'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
