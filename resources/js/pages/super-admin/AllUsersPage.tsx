import React, { useCallback, useEffect, useState } from 'react';
import { Search, Power } from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, AuthUser, Institute, UserRole } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Combobox } from '@/components/ui/Combobox';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';

const roleBadgeVariant = (role: UserRole) => {
    if (role === 'super_admin') return 'forest' as const;
    if (role === 'admin') return 'emerald' as const;
    if (role === 'admin_assistant') return 'blue' as const;
    if (role === 'teacher') return 'purple' as const;
    return 'amber' as const;
};

const roleLabel = (role: UserRole) => {
    if (role === 'super_admin') return 'Super Admin';
    if (role === 'admin') return 'Admin';
    if (role === 'admin_assistant') return 'Admin-Assistant';
    if (role === 'teacher') return 'Teacher';
    return 'Student';
};

export const AllUsersPage: React.FC = () => {
    const { user: currentUser } = useAuth();
    const toast = useToast();
    const [users, setUsers] = useState<AuthUser[]>([]);
    const [institutes, setInstitutes] = useState<Institute[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [instituteFilter, setInstituteFilter] = useState<string | number>('');

    useEffect(() => {
        api.get<ApiEnvelope<Institute[]>>('/super-admin/institutes', { params: { all: 1 } }).then((res) =>
            setInstitutes(res.data.data)
        );
    }, []);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<AuthUser[]>>('/super-admin/oversight/users', {
                params: {
                    search: search || undefined,
                    role: roleFilter || undefined,
                    institute_id: instituteFilter || undefined,
                },
            });
            setUsers(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err, 'Failed to load users.'));
        } finally {
            setLoading(false);
        }
    }, [search, roleFilter, instituteFilter, toast]);

    useEffect(() => {
        const t = setTimeout(fetchUsers, 200);
        return () => clearTimeout(t);
    }, [fetchUsers]);

    const handleToggleActive = async (target: AuthUser) => {
        try {
            const res = await api.patch<ApiEnvelope<AuthUser>>(
                `/super-admin/oversight/users/${target.id}/toggle-active`
            );
            toast.success(res.data.message);
            fetchUsers();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                    All Platform Users
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    Complete overview of every account across Instivra (Super Admins, Admins, Admin-Assistants, Teachers, and Students).
                </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search by name, email, NIC, contact..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                    />
                </div>
                <Combobox
                    options={institutes.map((i) => ({ value: i.id, label: i.name }))}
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
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Institute Admin</option>
                    <option value="admin_assistant">Admin-Assistant</option>
                    <option value="teacher">Teacher</option>
                    <option value="student">Student</option>
                </select>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase text-dark-muted">
                                <th className="px-5 py-3.5">User</th>
                                <th className="px-5 py-3.5">Role</th>
                                <th className="px-5 py-3.5">Institute</th>
                                <th className="px-5 py-3.5">NIC / Contact</th>
                                <th className="px-5 py-3.5">Last Login</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                                        Loading users...
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                                        No users found matching your filters.
                                    </td>
                                </tr>
                            ) : (
                                users.map((u) => {
                                    const isSelf = u.id === currentUser?.id;
                                    return (
                                        <tr
                                            key={u.id}
                                            className={isSelf ? 'bg-brand-50/50' : 'hover:bg-slate-50/60'}
                                        >
                                            <td className="px-5 py-3.5">
                                                <div className="font-bold text-dark-forest flex items-center gap-2">
                                                    <span>
                                                        {u.title ? `${u.title}. ` : ''}
                                                        {u.name}
                                                    </span>
                                                    {isSelf && <Badge variant="forest">You</Badge>}
                                                </div>
                                                <div className="text-xs text-dark-muted">{u.email}</div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <Badge variant={roleBadgeVariant(u.role)}>{roleLabel(u.role)}</Badge>
                                            </td>
                                            <td className="px-5 py-3.5 font-medium text-dark-forest">
                                                {u.institute?.name || <span className="text-slate-400">Platform</span>}
                                            </td>
                                            <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                <div>{u.nic_no || '—'}</div>
                                                <div className="text-slate-400">{u.contact_no || '—'}</div>
                                            </td>
                                            <td className="px-5 py-3.5 text-xs text-dark-muted">
                                                {u.last_login_at
                                                    ? new Date(u.last_login_at).toLocaleString()
                                                    : 'Never'}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <Badge variant={u.is_active ? 'emerald' : 'red'}>
                                                    {u.is_active ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                {!isSelf && (
                                                    <button
                                                        onClick={() => handleToggleActive(u)}
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                                            u.is_active
                                                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                                                : 'border-brand-200 text-brand-700 hover:bg-brand-50'
                                                        }`}
                                                    >
                                                        <Power className="w-3.5 h-3.5" />
                                                        <span>{u.is_active ? 'Deactivate' : 'Activate'}</span>
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
