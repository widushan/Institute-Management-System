import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search,
    Eye,
    ArrowRightCircle,
    XCircle,
    Building2,
    User,
    Mail,
    Phone,
    MapPin,
    IdCard,
    Trash2,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, InstituteSubmission } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const SubmissionsPage: React.FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const [items, setItems] = useState<InstituteSubmission[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [selected, setSelected] = useState<InstituteSubmission | null>(null);

    const fetchSubmissions = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<InstituteSubmission[]>>('/super-admin/submissions', {
                params: { search: search || undefined, status: statusFilter || undefined },
            });
            setItems(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load submissions.'));
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter, toast]);

    useEffect(() => {
        const t = setTimeout(fetchSubmissions, 200);
        return () => clearTimeout(t);
    }, [fetchSubmissions]);

    const handleMoveToRegistration = (submission: InstituteSubmission) => {
        navigate(`/super-admin/institutes?fromSubmission=${submission.id}`);
    };

    const handleReject = async (submission: InstituteSubmission) => {
        if (!confirm(`Reject submission from "${submission.institute_name}"?`)) return;
        try {
            await api.patch(`/super-admin/submissions/${submission.id}/status`, {
                status: 'rejected',
            });
            toast.success('Submission marked as rejected.');
            setSelected(null);
            fetchSubmissions();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleDelete = async (submission: InstituteSubmission) => {
        if (!confirm(`Delete submission from "${submission.institute_name}" permanently?`)) return;
        try {
            await api.delete(`/super-admin/submissions/${submission.id}`);
            toast.success('Submission deleted.');
            setSelected(null);
            fetchSubmissions();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                    Institute Submissions
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    Incoming onboarding requests from <span className="font-semibold text-brand-700">instivra.vercel.app/request-institute</span>. Review details and move approved requests directly into Institute Registration.
                </p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search institute, owner, NIC, email, district..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                    />
                </div>
                <div className="flex items-center gap-2">
                    {['', 'pending', 'registered', 'rejected'].map((st) => (
                        <button
                            key={st || 'all'}
                            onClick={() => setStatusFilter(st)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                                statusFilter === st
                                    ? 'bg-dark-forest text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {st || 'All'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-dark-muted">
                                <th className="px-5 py-3.5">Institute Details</th>
                                <th className="px-5 py-3.5">Primary Administrator / Owner</th>
                                <th className="px-5 py-3.5">Scale</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                                        Loading submissions...
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                                        No submissions found matching your filter.
                                    </td>
                                </tr>
                            ) : (
                                items.map((sub) => (
                                    <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                {sub.logo_url ? (
                                                    <img
                                                        src={sub.logo_url}
                                                        alt={sub.institute_name}
                                                        className="w-10 h-10 rounded-xl object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                                                        <Building2 className="w-5 h-5" />
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-bold text-dark-forest">{sub.institute_name}</div>
                                                    <div className="text-xs text-dark-muted">
                                                        {sub.category} {sub.district ? `· ${sub.district}` : ''}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="font-semibold text-dark-forest">{sub.owner_name}</div>
                                            <div className="text-xs text-dark-muted">{sub.owner_email}</div>
                                            <div className="text-[11px] text-slate-400">
                                                NIC: {sub.owner_nic} · {sub.owner_phone}
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 text-xs text-dark-muted">
                                            <div>{sub.student_count || 'N/A'}</div>
                                            {sub.estimated_classes && (
                                                <div className="text-slate-400">~{sub.estimated_classes} classes</div>
                                            )}
                                        </td>
                                        <td className="px-5 py-4">
                                            <Badge
                                                variant={
                                                    sub.status === 'registered'
                                                        ? 'emerald'
                                                        : sub.status === 'rejected'
                                                        ? 'red'
                                                        : 'amber'
                                                }
                                            >
                                                {sub.status}
                                            </Badge>
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <button
                                                    onClick={() => setSelected(sub)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                                                    title="View Details"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                {sub.status !== 'registered' && (
                                                    <button
                                                        onClick={() => handleMoveToRegistration(sub)}
                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                                    >
                                                        <ArrowRightCircle className="w-4 h-4" />
                                                        <span>Move to Registration</span>
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDelete(sub)}
                                                    className="p-2 rounded-xl border border-red-100 text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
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

            {/* Detail Modal */}
            <Modal
                open={!!selected}
                onClose={() => setSelected(null)}
                title={selected?.institute_name || 'Submission Details'}
                subtitle="Review submitted Institute & Primary Administrator information"
                size="lg"
            >
                {selected && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-surface-mint/50 border border-brand-100">
                            <div className="flex items-start gap-2.5">
                                <Building2 className="w-4 h-4 text-brand-600 mt-0.5 shrink-0" />
                                <div>
                                    <div className="text-[11px] font-bold uppercase text-dark-muted">Institution Type</div>
                                    <div className="text-sm font-semibold text-dark-forest">{selected.category}</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                                <MapPin className="w-4 h-4 text-brand-600 mt-0.5 shrink-0" />
                                <div>
                                    <div className="text-[11px] font-bold uppercase text-dark-muted">District / City</div>
                                    <div className="text-sm font-semibold text-dark-forest">{selected.district || '—'}</div>
                                </div>
                            </div>
                            <div className="sm:col-span-2">
                                <div className="text-[11px] font-bold uppercase text-dark-muted mb-1">Description</div>
                                <p className="text-sm text-dark-forest/85">
                                    {selected.institute_description || 'No description provided.'}
                                </p>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-dark-muted mb-3">
                                Primary Administrator / Owner Contact
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
                                    <User className="w-4 h-4 text-brand-600" />
                                    <div>
                                        <div className="text-[10px] uppercase text-slate-400 font-bold">Full Name</div>
                                        <div className="text-sm font-semibold text-dark-forest">{selected.owner_name}</div>
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
                                    <IdCard className="w-4 h-4 text-brand-600" />
                                    <div>
                                        <div className="text-[10px] uppercase text-slate-400 font-bold">NIC Number</div>
                                        <div className="text-sm font-semibold text-dark-forest">{selected.owner_nic}</div>
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
                                    <Mail className="w-4 h-4 text-brand-600" />
                                    <div>
                                        <div className="text-[10px] uppercase text-slate-400 font-bold">Official Email</div>
                                        <div className="text-sm font-semibold text-dark-forest">{selected.owner_email}</div>
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
                                    <Phone className="w-4 h-4 text-brand-600" />
                                    <div>
                                        <div className="text-[10px] uppercase text-slate-400 font-bold">Phone / WhatsApp</div>
                                        <div className="text-sm font-semibold text-dark-forest">{selected.owner_phone}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
                            {selected.status === 'pending' && (
                                <button
                                    onClick={() => handleReject(selected)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                                >
                                    <XCircle className="w-4 h-4" />
                                    <span>Reject Request</span>
                                </button>
                            )}
                            {selected.status !== 'registered' && (
                                <button
                                    onClick={() => handleMoveToRegistration(selected)}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                                >
                                    <ArrowRightCircle className="w-4 h-4" />
                                    <span>Move to Registration (+ Add Institute)</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};
