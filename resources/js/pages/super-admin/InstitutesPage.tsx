import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
    Plus,
    Search,
    Building2,
    Eye,
    Edit2,
    Trash2,
    Upload,
    ShieldCheck,
    Sparkles,
    Ban,
    CheckCircle2,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, Institute } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

interface InstituteFormState {
    submission_id: number | null;
    name: string;
    category: string;
    district: string;
    description: string;
    owner_name: string;
    owner_nic: string;
    owner_email: string;
    owner_phone: string;
    estimated_classes: string;
    student_count_range: string;
    status: 'active' | 'inactive' | 'suspended';
    create_primary_admin: boolean;
    admin_name: string;
    admin_email: string;
    admin_password: string;
    admin_nic: string;
    admin_phone: string;
}

const emptyForm: InstituteFormState = {
    submission_id: null,
    name: '',
    category: 'Tuition Institute',
    district: '',
    description: '',
    owner_name: '',
    owner_nic: '',
    owner_email: '',
    owner_phone: '',
    estimated_classes: '',
    student_count_range: '100 - 500 Students',
    status: 'active',
    create_primary_admin: true,
    admin_name: '',
    admin_email: '',
    admin_password: '',
    admin_nic: '',
    admin_phone: '',
};

export const InstitutesPage: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const toast = useToast();
    const [institutes, setInstitutes] = useState<Institute[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<InstituteFormState>(emptyForm);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const fetchInstitutes = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<Institute[]>>('/super-admin/institutes', {
                params: { search: search || undefined },
            });
            setInstitutes(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load institutes.'));
        } finally {
            setLoading(false);
        }
    }, [search, toast]);

    useEffect(() => {
        const t = setTimeout(fetchInstitutes, 200);
        return () => clearTimeout(t);
    }, [fetchInstitutes]);

    // Handle "Move to Registration" pre-fill from Submissions page
    useEffect(() => {
        const fromSubmission = searchParams.get('fromSubmission');
        if (!fromSubmission) return;

        api.get<ApiEnvelope<Record<string, unknown>>>(`/super-admin/submissions/${fromSubmission}/prefill`)
            .then((res) => {
                const d = res.data.data;
                setEditingId(null);
                setLogoFile(null);
                setLogoPreview((d.logo_url as string) || null);
                setForm({
                    submission_id: Number(d.submission_id),
                    name: String(d.name || ''),
                    category: String(d.category || 'Tuition Institute'),
                    district: String(d.district || ''),
                    description: String(d.description || ''),
                    owner_name: String(d.owner_name || ''),
                    owner_nic: String(d.owner_nic || ''),
                    owner_email: String(d.owner_email || ''),
                    owner_phone: String(d.owner_phone || ''),
                    estimated_classes: d.estimated_classes ? String(d.estimated_classes) : '',
                    student_count_range: String(d.student_count_range || '100 - 500 Students'),
                    status: 'active',
                    create_primary_admin: true,
                    admin_name: String(d.owner_name || ''),
                    admin_email: String(d.owner_email || ''),
                    admin_password: '',
                    admin_nic: String(d.owner_nic || ''),
                    admin_phone: String(d.owner_phone || ''),
                });
                setModalOpen(true);
                toast.toast('Submission details pre-filled into Institute Registration!', 'info');
                setSearchParams({}, { replace: true });
            })
            .catch((err) => {
                toast.error(extractApiError(err, 'Could not load submission pre-fill data.'));
                setSearchParams({}, { replace: true });
            });
    }, [searchParams, setSearchParams, toast]);

    const openCreateModal = () => {
        setEditingId(null);
        setForm(emptyForm);
        setLogoFile(null);
        setLogoPreview(null);
        setModalOpen(true);
    };

    const openEditModal = (inst: Institute) => {
        setEditingId(inst.id);
        setLogoFile(null);
        setLogoPreview(inst.logo_url);
        setForm({
            submission_id: inst.submission_id,
            name: inst.name,
            category: inst.category,
            district: inst.district || '',
            description: inst.description || '',
            owner_name: inst.owner_name,
            owner_nic: inst.owner_nic,
            owner_email: inst.owner_email,
            owner_phone: inst.owner_phone,
            estimated_classes: inst.estimated_classes ? String(inst.estimated_classes) : '',
            student_count_range: inst.student_count_range || '100 - 500 Students',
            status: inst.status,
            create_primary_admin: false,
            admin_name: '',
            admin_email: '',
            admin_password: '',
            admin_nic: '',
            admin_phone: '',
        });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const fd = new FormData();
            if (form.submission_id) fd.append('submission_id', String(form.submission_id));
            fd.append('name', form.name);
            fd.append('category', form.category);
            if (form.district) fd.append('district', form.district);
            if (form.description) fd.append('description', form.description);
            fd.append('owner_name', form.owner_name);
            fd.append('owner_nic', form.owner_nic);
            fd.append('owner_email', form.owner_email);
            fd.append('owner_phone', form.owner_phone);
            if (form.estimated_classes) fd.append('estimated_classes', form.estimated_classes);
            if (form.student_count_range) fd.append('student_count_range', form.student_count_range);
            fd.append('status', form.status);
            if (logoFile) fd.append('logo', logoFile);

            if (!editingId && form.create_primary_admin) {
                fd.append('create_primary_admin', '1');
                fd.append('admin_name', form.admin_name || form.owner_name);
                fd.append('admin_email', form.admin_email || form.owner_email);
                fd.append('admin_password', form.admin_password);
                fd.append('admin_nic', form.admin_nic || form.owner_nic);
                fd.append('admin_phone', form.admin_phone || form.owner_phone);
            }

            if (editingId) {
                await api.post(`/super-admin/institutes/${editingId}`, fd);
                toast.success('Institute updated successfully.');
            } else {
                await api.post('/super-admin/institutes', fd);
                toast.success('Institute registered successfully!');
            }
            setModalOpen(false);
            fetchInstitutes();
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to save institute.'));
        } finally {
            setSaving(false);
        }
    };

    const handleToggleBlock = async (inst: Institute) => {
        const isBlocking = inst.status === 'active';
        const confirmMsg = isBlocking
            ? `Block "${inst.name}"? All Admins, Admin-Assistants, Teachers, and Students of this institute will be logged out immediately and unable to access the application.`
            : `Unblock "${inst.name}" and restore workspace access for all its users?`;
        if (!confirm(confirmMsg)) return;
        try {
            const res = await api.patch<ApiEnvelope<Institute>>(`/super-admin/institutes/${inst.id}/toggle-block`);
            toast.success(res.data.message);
            fetchInstitutes();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleDelete = async (inst: Institute) => {
        if (!confirm(`Delete institute "${inst.name}"?`)) return;
        try {
            await api.delete(`/super-admin/institutes/${inst.id}`);
            toast.success('Institute deleted.');
            fetchInstitutes();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">Institutes</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Register institutes, provision primary administrators, and inspect everything added within each institute workspace.
                    </p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Institute</span>
                </button>
            </div>

            {/* Search */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search institutes by name, owner, district, category..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-dark-muted">
                                <th className="px-5 py-3.5">Institute</th>
                                <th className="px-5 py-3.5">Owner / Primary Contact</th>
                                <th className="px-5 py-3.5">Workspace Metrics</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                                        Loading institutes...
                                    </td>
                                </tr>
                            ) : institutes.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                                        No institutes registered yet. Click "+ Add Institute" to get started.
                                    </td>
                                </tr>
                            ) : (
                                institutes.map((inst) => (
                                    <tr key={inst.id} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                {inst.logo_url ? (
                                                    <img
                                                        src={inst.logo_url}
                                                        alt={inst.name}
                                                        className="w-10 h-10 rounded-xl object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                                                        <Building2 className="w-5 h-5" />
                                                    </div>
                                                )}
                                                <div>
                                                    <Link
                                                        to={`/super-admin/institutes/${inst.id}`}
                                                        className="font-bold text-dark-forest hover:text-brand-600 transition-colors"
                                                    >
                                                        {inst.name}
                                                    </Link>
                                                    <div className="text-xs text-dark-muted">
                                                        {inst.category} {inst.district ? `· ${inst.district}` : ''}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="font-semibold text-dark-forest">{inst.owner_name}</div>
                                            <div className="text-xs text-dark-muted">{inst.owner_email}</div>
                                            <div className="text-[11px] text-slate-400">{inst.owner_phone}</div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex flex-wrap gap-1.5">
                                                <Badge variant="forest">{inst.admins_count ?? 0} Admins</Badge>
                                                <Badge variant="blue">{inst.admin_assistants_count ?? 0} Assistants</Badge>
                                                <Badge variant="slate">{inst.teachers_count ?? 0} Teachers</Badge>
                                                <Badge variant="emerald">{inst.school_classes_count ?? 0} Classes</Badge>
                                                <Badge variant="purple">{inst.students_count ?? 0} Students</Badge>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <Badge
                                                variant={
                                                    inst.status === 'active'
                                                        ? 'emerald'
                                                        : inst.status === 'suspended'
                                                        ? 'red'
                                                        : 'slate'
                                                }
                                            >
                                                {inst.status === 'suspended' ? 'Blocked' : inst.status}
                                            </Badge>
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <Link
                                                    to={`/super-admin/institutes/${inst.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-mint text-brand-800 hover:bg-brand-100 text-xs font-bold transition-colors"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>Inspect</span>
                                                </Link>
                                                <button
                                                    onClick={() => handleToggleBlock(inst)}
                                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                                        inst.status === 'active'
                                                            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                                            : 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                                                    }`}
                                                    title={
                                                        inst.status === 'active'
                                                            ? 'Block Institute Access'
                                                            : 'Unblock Institute Access'
                                                    }
                                                >
                                                    {inst.status === 'active' ? (
                                                        <>
                                                            <Ban className="w-3.5 h-3.5" />
                                                            <span>Block</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                            <span>Unblock</span>
                                                        </>
                                                    )}
                                                </button>
                                                <button
                                                    onClick={() => openEditModal(inst)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                                    title="Edit"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(inst)}
                                                    className="p-2 rounded-xl border border-red-100 text-red-500 hover:bg-red-50 cursor-pointer"
                                                    title="Delete"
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

            {/* Add / Edit Institute Modal */}
            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? 'Edit Institute' : 'Register New Institute'}
                subtitle={
                    form.submission_id
                        ? `Pre-filled from Onboarding Submission #${form.submission_id}`
                        : 'Create an institute workspace and optionally provision its primary administrator.'
                }
                size="2xl"
            >
                <form onSubmit={handleSubmit} className="space-y-6">
                    {form.submission_id && !editingId && (
                        <div className="p-3.5 rounded-2xl bg-brand-50 border border-brand-200 text-brand-800 text-xs flex items-center gap-2.5 font-medium">
                            <Sparkles className="w-4 h-4 text-brand-600 shrink-0" />
                            <span>
                                Pre-filled from Submission #{form.submission_id}. Set the Primary Admin password below and submit to register & mark submission completed.
                            </span>
                        </div>
                    )}

                    {/* Section 1: Institute Details */}
                    <div className="space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-slate-100 pb-2">
                            1. Institute Details
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-dark-forest mb-1">
                                    Institute / Academy Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Institution Type</label>
                                <select
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-500"
                                >
                                    <option value="Tuition Institute">Tuition Institute / Center</option>
                                    <option value="Academy">Academic Academy</option>
                                    <option value="Higher Education">Higher Education Institute</option>
                                    <option value="Private School">Private School / College</option>
                                    <option value="Other">Other Learning Center</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">District / City</label>
                                <input
                                    type="text"
                                    value={form.district}
                                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                                    placeholder="e.g. Colombo, Kandy"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Estimated Classes</label>
                                <input
                                    type="number"
                                    min={1}
                                    value={form.estimated_classes}
                                    onChange={(e) => setForm({ ...form, estimated_classes: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Estimated Students</label>
                                <select
                                    value={form.student_count_range}
                                    onChange={(e) => setForm({ ...form, student_count_range: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-500"
                                >
                                    <option value="Under 100 Students">Under 100 Students</option>
                                    <option value="100 - 500 Students">100 - 500 Students</option>
                                    <option value="500 - 2,000 Students">500 - 2,000 Students</option>
                                    <option value="2,000+ Students">2,000+ Students</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Status</label>
                                <select
                                    value={form.status}
                                    onChange={(e) => setForm({ ...form, status: e.target.value as InstituteFormState['status'] })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-500"
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="suspended">Suspended</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Official Logo</label>
                                <div className="flex items-center gap-3">
                                    {logoPreview && (
                                        <img
                                            src={logoPreview}
                                            alt="Preview"
                                            className="w-10 h-10 rounded-lg border border-slate-200 object-contain"
                                        />
                                    )}
                                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-dark-forest hover:bg-slate-50 cursor-pointer">
                                        <Upload className="w-3.5 h-3.5 text-brand-600" />
                                        <span>{logoFile ? logoFile.name : 'Upload Logo'}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) {
                                                    setLogoFile(f);
                                                    setLogoPreview(URL.createObjectURL(f));
                                                }
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-dark-forest mb-1">Description</label>
                                <textarea
                                    rows={2}
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Owner Details */}
                    <div className="space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-slate-100 pb-2">
                            2. Primary Administrator / Owner Contact
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Owner Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={form.owner_name}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            owner_name: e.target.value,
                                            admin_name: form.admin_name || e.target.value,
                                        })
                                    }
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Owner NIC No *</label>
                                <input
                                    type="text"
                                    required
                                    value={form.owner_nic}
                                    onChange={(e) => setForm({ ...form, owner_nic: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Owner Official Email *</label>
                                <input
                                    type="email"
                                    required
                                    value={form.owner_email}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            owner_email: e.target.value,
                                            admin_email: form.admin_email || e.target.value,
                                        })
                                    }
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-dark-forest mb-1">Contact / WhatsApp *</label>
                                <input
                                    type="text"
                                    required
                                    value={form.owner_phone}
                                    onChange={(e) => setForm({ ...form, owner_phone: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Section 3: Optional Primary Admin Account Creation */}
                    {!editingId && (
                        <div className="p-4 rounded-2xl bg-surface-mint/60 border border-brand-200/80 space-y-4">
                            <label className="flex items-center gap-2.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.create_primary_admin}
                                    onChange={(e) => setForm({ ...form, create_primary_admin: e.target.checked })}
                                    className="w-4 h-4 accent-brand-600 rounded"
                                />
                                <ShieldCheck className="w-4 h-4 text-brand-700" />
                                <span className="text-xs font-bold text-dark-forest">
                                    Also create Primary Institute Admin login credentials now
                                </span>
                            </label>

                            {form.create_primary_admin && (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                                    <div>
                                        <label className="block text-xs font-bold text-dark-forest mb-1">Admin Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={form.admin_name}
                                            onChange={(e) => setForm({ ...form, admin_name: e.target.value })}
                                            placeholder="Primary Admin Name"
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-dark-forest mb-1">Login Email *</label>
                                        <input
                                            type="email"
                                            required
                                            value={form.admin_email}
                                            onChange={(e) => setForm({ ...form, admin_email: e.target.value })}
                                            placeholder="admin@institute.com"
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-dark-forest mb-1">
                                            Initial Password * (min 8 chars)
                                        </label>
                                        <PasswordInput
                                            required
                                            minLength={8}
                                            value={form.admin_password}
                                            onChange={(e) => setForm({ ...form, admin_password: e.target.value })}
                                            placeholder="Set initial password"
                                            className="w-full py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-500"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                        >
                            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Register Institute'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
