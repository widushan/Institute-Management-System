import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, Institute, StaffUser } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Combobox } from '@/components/ui/Combobox';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

export const StaffManagementPage: React.FC = () => {
    const toast = useToast();
    const [staff, setStaff] = useState<StaffUser[]>([]);
    const [institutes, setInstitutes] = useState<Institute[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [instituteFilter, setInstituteFilter] = useState<string | number>('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<StaffUser | null>(null);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        institute_id: '' as string | number,
        role: 'admin' as 'admin' | 'admin_assistant',
        name: '',
        email: '',
        password: '',
        nic_no: '',
        contact_no: '',
        is_active: true,
    });

    useEffect(() => {
        api.get<ApiEnvelope<Institute[]>>('/super-admin/institutes', { params: { all: 1 } }).then((res) =>
            setInstitutes(res.data.data)
        );
    }, []);

    const fetchStaff = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<StaffUser[]>>('/super-admin/staff', {
                params: {
                    search: search || undefined,
                    role: roleFilter || undefined,
                    institute_id: instituteFilter || undefined,
                },
            });
            setStaff(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    }, [search, roleFilter, instituteFilter, toast]);

    useEffect(() => {
        const t = setTimeout(fetchStaff, 200);
        return () => clearTimeout(t);
    }, [fetchStaff]);

    const openCreate = () => {
        setEditing(null);
        setForm({
            institute_id: '',
            role: 'admin',
            name: '',
            email: '',
            password: '',
            nic_no: '',
            contact_no: '',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (item: StaffUser) => {
        setEditing(item);
        setForm({
            institute_id: item.institute_id,
            role: item.role,
            name: item.name,
            email: item.email,
            password: '',
            nic_no: item.nic_no || '',
            contact_no: item.contact_no || '',
            is_active: item.is_active,
        });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.institute_id) {
            toast.error('Please select an institute.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                ...form,
                institute_id: Number(form.institute_id),
                password: form.password || undefined,
            };
            if (editing) {
                await api.put(`/super-admin/staff/${editing.id}`, payload);
                toast.success('Staff account updated.');
            } else {
                await api.post('/super-admin/staff', payload);
                toast.success('Staff account created successfully.');
            }
            setModalOpen(false);
            fetchStaff();
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: StaffUser) => {
        if (!confirm(`Delete account for "${item.name}"?`)) return;
        try {
            await api.delete(`/super-admin/staff/${item.id}`);
            toast.success('Staff account deleted.');
            fetchStaff();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const instituteOptions = institutes.map((i) => ({
        value: i.id,
        label: i.name,
        sublabel: i.district || i.category,
    }));

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                        Institute Staff (Admins & Assistants)
                    </h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Provision and manage Admin and Admin-Assistant credentials for all registered institutes.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Admin / Assistant</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search by name, email, NIC..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                    />
                </div>
                <Combobox
                    options={instituteOptions}
                    value={instituteFilter}
                    onChange={setInstituteFilter}
                    placeholder="Filter by Institute..."
                    clearable
                />
                <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                    <option value="">All Roles</option>
                    <option value="admin">Admins Only</option>
                    <option value="admin_assistant">Admin-Assistants Only</option>
                </select>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">Staff Member</th>
                                <th className="px-5 py-3.5">Institute</th>
                                <th className="px-5 py-3.5">Role</th>
                                <th className="px-5 py-3.5">NIC / Contact</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading...</td>
                                </tr>
                            ) : staff.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                                        No institute staff found.
                                    </td>
                                </tr>
                            ) : (
                                staff.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-dark-forest">{s.name}</div>
                                            <div className="text-xs text-dark-muted">{s.email}</div>
                                        </td>
                                        <td className="px-5 py-3.5 font-medium text-dark-forest">
                                            {s.institute?.name || '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant={s.role === 'admin' ? 'emerald' : 'blue'}>
                                                {s.role === 'admin' ? 'Admin' : 'Admin-Assistant'}
                                            </Badge>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-dark-muted">
                                            <div>{s.nic_no || '—'}</div>
                                            <div className="text-slate-400">{s.contact_no || '—'}</div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <Badge variant={s.is_active ? 'emerald' : 'red'}>
                                                {s.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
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
                title={editing ? 'Edit Staff Account' : 'Create Institute Admin / Assistant'}
                subtitle="Assign login credentials to an institute workspace."
                size="md"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Institute *</label>
                        <Combobox
                            options={instituteOptions}
                            value={form.institute_id}
                            onChange={(val) => setForm({ ...form, institute_id: val })}
                            placeholder="Search & select institute..."
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Role *</label>
                        <select
                            value={form.role}
                            onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'admin_assistant' })}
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
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">NIC No</label>
                            <input
                                type="text"
                                value={form.nic_no}
                                onChange={(e) => setForm({ ...form, nic_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Contact No</label>
                            <input
                                type="text"
                                value={form.contact_no}
                                onChange={(e) => setForm({ ...form, contact_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">Login Email *</label>
                        <input
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-dark-forest mb-1">
                            Password {editing ? '(leave blank to keep current)' : '* (min 8 chars)'}
                        </label>
                        <PasswordInput
                            required={!editing}
                            minLength={8}
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            className="w-full py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                    </div>
                    {editing && (
                        <label className="flex items-center gap-2 text-xs font-semibold text-dark-forest">
                            <input
                                type="checkbox"
                                checked={form.is_active}
                                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                className="accent-brand-600"
                            />
                            Account Active
                        </label>
                    )}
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
                            {saving ? 'Saving...' : editing ? 'Update Account' : 'Create Account'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
