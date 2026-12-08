import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserCheck, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { ApiEnvelope, StaffUser } from '@/types';
import { Badge } from '@/components/ui/Badge';

interface Props {
    variant: 'admins' | 'admin-assistants';
}

export const InstituteStaffListPage: React.FC<Props> = ({ variant }) => {
    const [items, setItems] = useState<StaffUser[]>([]);
    const [loading, setLoading] = useState(true);

    const isAdmins = variant === 'admins';

    useEffect(() => {
        setLoading(true);
        api.get<ApiEnvelope<StaffUser[]>>(isAdmins ? '/admin/admins' : '/admin/admin-assistants')
            .then((res) => setItems(res.data.data))
            .finally(() => setLoading(false));
    }, [isAdmins]);

    const currentLoggedIn = items.find((u) => u.is_current_user);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">
                    {isAdmins ? 'Institute Admins' : 'Institute Admin-Assistants'}
                </h1>
                <p className="text-sm text-dark-muted mt-1">
                    {isAdmins
                        ? 'Administrators provisioned by the Super Admin for your institute.'
                        : 'Admin-Assistants provisioned by the Super Admin for your institute.'}
                </p>
            </div>

            {currentLoggedIn && (
                <div className="p-4 rounded-2xl bg-surface-mint border border-brand-200 flex items-center gap-3 text-sm text-dark-forest">
                    <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0" />
                    <div>
                        You are currently logged in as{' '}
                        <strong className="font-bold text-brand-800">{currentLoggedIn.name}</strong> ({currentLoggedIn.email}).
                    </div>
                </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-dark-muted">
                                <th className="px-5 py-3.5">Name</th>
                                <th className="px-5 py-3.5">Email</th>
                                <th className="px-5 py-3.5">NIC No</th>
                                <th className="px-5 py-3.5">Contact No</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5">Session</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                                        Loading...
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                                        No {isAdmins ? 'admins' : 'admin-assistants'} assigned to this institute yet.
                                    </td>
                                </tr>
                            ) : (
                                items.map((u) => (
                                    <tr
                                        key={u.id}
                                        className={
                                            u.is_current_user
                                                ? 'bg-brand-50/60 hover:bg-brand-50 transition-colors'
                                                : 'hover:bg-slate-50/60 transition-colors'
                                        }
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2.5">
                                                <div
                                                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                                        u.is_current_user
                                                            ? 'bg-brand-500 text-white'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {isAdmins ? (
                                                        <ShieldCheck className="w-4 h-4" />
                                                    ) : (
                                                        <UserCheck className="w-4 h-4" />
                                                    )}
                                                </div>
                                                <div className="font-bold text-dark-forest">{u.name}</div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 text-dark-muted">{u.email}</td>
                                        <td className="px-5 py-4 text-dark-muted">{u.nic_no || '—'}</td>
                                        <td className="px-5 py-4 text-dark-muted">{u.contact_no || '—'}</td>
                                        <td className="px-5 py-4">
                                            <Badge variant={u.is_active ? 'emerald' : 'red'}>
                                                {u.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </td>
                                        <td className="px-5 py-4">
                                            {u.is_current_user ? (
                                                <Badge variant="forest">Currently Logged In (You)</Badge>
                                            ) : (
                                                <span className="text-xs text-slate-400">
                                                    {u.last_login_at
                                                        ? `Last login ${new Date(u.last_login_at).toLocaleDateString()}`
                                                        : 'Never logged in'}
                                                </span>
                                            )}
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
