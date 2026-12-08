import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Inbox,
    Building2,
    UserCog,
    Globe,
    ShieldCheck,
    Users,
    BookOpen,
    Layers,
    GraduationCap,
    School,
    UserCheck,
    CreditCard,
    Receipt,
    IdCard,
    FileBarChart2,
    LogOut,
    Menu,
    X,
    ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/Badge';

interface NavItem {
    label: string;
    to: string;
    icon: React.ReactNode;
}

interface NavSection {
    title: string;
    items: NavItem[];
}

const superAdminSections: NavSection[] = [
    {
        title: 'Overview',
        items: [
            { label: 'Dashboard', to: '/super-admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Onboarding',
        items: [
            { label: 'Submissions', to: '/super-admin/submissions', icon: <Inbox className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Institute Management',
        items: [
            { label: 'Institutes', to: '/super-admin/institutes', icon: <Building2 className="w-4 h-4" /> },
            { label: 'Institute Staff', to: '/super-admin/staff', icon: <UserCog className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Analytics & Reports',
        items: [
            { label: 'Institute Reports', to: '/super-admin/reports', icon: <FileBarChart2 className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Platform Oversight',
        items: [
            { label: 'Global Directory', to: '/super-admin/oversight', icon: <Globe className="w-4 h-4" /> },
            { label: 'All Users', to: '/super-admin/users', icon: <Users className="w-4 h-4" /> },
        ],
    },
];

const adminSections: NavSection[] = [
    {
        title: 'Overview',
        items: [
            { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Institute Content',
        items: [
            { label: 'Admins', to: '/admin/admins', icon: <ShieldCheck className="w-4 h-4" /> },
            { label: 'Admin-Assistants', to: '/admin/admin-assistants', icon: <UserCheck className="w-4 h-4" /> },
            { label: 'Subjects', to: '/admin/subjects', icon: <BookOpen className="w-4 h-4" /> },
            { label: 'Grades', to: '/admin/grades', icon: <Layers className="w-4 h-4" /> },
            { label: 'Teachers', to: '/admin/teachers', icon: <Users className="w-4 h-4" /> },
            { label: 'Classes', to: '/admin/classes', icon: <School className="w-4 h-4" /> },
            { label: 'Students', to: '/admin/students', icon: <GraduationCap className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Class Payments',
        items: [
            { label: 'Payment Types', to: '/admin/payment-types', icon: <CreditCard className="w-4 h-4" /> },
            { label: 'Class Fees', to: '/admin/class-fees', icon: <Receipt className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Analytics & Reports',
        items: [
            { label: 'Income & Reports', to: '/admin/reports', icon: <FileBarChart2 className="w-4 h-4" /> },
        ],
    },
];

const teacherSections: NavSection[] = [
    {
        title: 'Overview',
        items: [
            { label: 'Dashboard', to: '/teacher/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Teaching',
        items: [
            { label: 'My Classes', to: '/teacher/classes', icon: <School className="w-4 h-4" /> },
            { label: 'My Students', to: '/teacher/students', icon: <GraduationCap className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Analytics & Reports',
        items: [
            { label: 'Fee Payments', to: '/teacher/payments', icon: <Receipt className="w-4 h-4" /> },
            { label: 'Income & Reports', to: '/teacher/reports', icon: <FileBarChart2 className="w-4 h-4" /> },
        ],
    },
];

const studentSections: NavSection[] = [
    {
        title: 'Overview',
        items: [
            { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        ],
    },
    {
        title: 'My Learning',
        items: [
            { label: 'My Classes', to: '/student/classes', icon: <School className="w-4 h-4" /> },
            { label: 'Fee Payments', to: '/student/payments', icon: <Receipt className="w-4 h-4" /> },
        ],
    },
    {
        title: 'Identity',
        items: [
            { label: 'My ID Card', to: '/student/id-card', icon: <IdCard className="w-4 h-4" /> },
        ],
    },
];

export const PortalLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    if (!user) return null;

    const isSuperAdmin = user.role === 'super_admin';
    const sections =
        user.role === 'super_admin'
            ? superAdminSections
            : user.role === 'teacher'
            ? teacherSections
            : user.role === 'student'
            ? studentSections
            : adminSections;

    const roleLabel =
        user.role === 'super_admin'
            ? 'Super Admin'
            : user.role === 'admin'
            ? 'Institute Admin'
            : user.role === 'admin_assistant'
            ? 'Admin Assistant'
            : user.role === 'teacher'
            ? 'Teacher'
            : 'Student';

    const roleBadgeVariant =
        user.role === 'super_admin'
            ? 'forest'
            : user.role === 'admin'
            ? 'emerald'
            : user.role === 'admin_assistant'
            ? 'blue'
            : user.role === 'teacher'
            ? 'purple'
            : 'amber';

    const workspaceSubtitle =
        user.role === 'super_admin'
            ? 'Platform Control Center'
            : user.role === 'teacher'
            ? 'Teacher Portal'
            : user.role === 'student'
            ? 'Student Portal'
            : 'Institute Workspace';

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const SidebarContent = (
        <div className="flex flex-col h-full bg-dark-forest text-white">
            {/* Brand Header */}
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center shrink-0 overflow-hidden">
                        {!isSuperAdmin && user.institute?.logo_url ? (
                            <img src={user.institute.logo_url} alt={user.institute.name} className="w-full h-full object-cover" />
                        ) : (
                            <span className="font-serif font-bold text-brand-300 text-lg">I</span>
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="font-serif font-bold text-base tracking-tight text-white truncate">
                            {isSuperAdmin ? 'Instivra' : user.institute?.name || 'Instivra'}
                        </div>
                        <div className="text-[11px] text-brand-300/80 font-medium truncate">
                            {workspaceSubtitle}
                        </div>
                    </div>
                </div>
                <button
                    onClick={() => setMobileOpen(false)}
                    className="lg:hidden p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
                {sections.map((section) => (
                    <div key={section.title}>
                        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-brand-200/50">
                            {section.title}
                        </div>
                        <div className="space-y-1">
                            {section.items.map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    onClick={() => setMobileOpen(false)}
                                    className={({ isActive }) =>
                                        `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                                            isActive
                                                ? 'bg-brand-500 text-white shadow-md shadow-brand-500/25'
                                                : 'text-white/75 hover:text-white hover:bg-white/8'
                                        }`
                                    }
                                >
                                    <span className="flex items-center gap-3">
                                        {item.icon}
                                        <span>{item.label}</span>
                                    </span>
                                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                                </NavLink>
                            ))}
                        </div>
                    </div>
                ))}
            </nav>

            {/* User Footer */}
            <div className="p-4 border-t border-white/10 bg-black/15">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-brand-500 text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white truncate">{user.name}</div>
                        <div className="text-[11px] text-white/60 truncate">{user.email}</div>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-white/85 hover:text-red-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex bg-[#F5F9F7]">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
                    <div className="relative z-10 w-72 max-w-[85vw] h-full">{SidebarContent}</div>
                </div>
            )}

            {/* Main Content Column */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden p-2 rounded-xl text-dark-forest hover:bg-slate-100"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-sm font-bold text-dark-forest truncate">
                                {isSuperAdmin ? 'Instivra Super Admin Portal' : user.institute?.name}
                            </span>
                            <Badge variant={roleBadgeVariant}>
                                {roleLabel}
                            </Badge>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <div className="text-xs font-bold text-dark-forest">{user.name}</div>
                            <div className="text-[11px] text-dark-muted">{user.email}</div>
                        </div>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
            </div>
        </div>
    );
};
