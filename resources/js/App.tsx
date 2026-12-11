import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';
import { PortalLayout } from '@/layouts/PortalLayout';
import { LoginPage } from '@/pages/LoginPage';
import { SuperAdminDashboard } from '@/pages/super-admin/SuperAdminDashboard';
import { SubmissionsPage } from '@/pages/super-admin/SubmissionsPage';
import { InstitutesPage } from '@/pages/super-admin/InstitutesPage';
import { InstituteDetailPage } from '@/pages/super-admin/InstituteDetailPage';
import { StaffManagementPage } from '@/pages/super-admin/StaffManagementPage';
import { OversightPage } from '@/pages/super-admin/OversightPage';
import { AllUsersPage } from '@/pages/super-admin/AllUsersPage';
import { SuperAdminReportsPage } from '@/pages/super-admin/SuperAdminReportsPage';
import { ApiDocPage } from '@/pages/super-admin/ApiDocPage';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { InstituteStaffListPage } from '@/pages/admin/InstituteStaffListPage';
import { SubjectsPage } from '@/pages/admin/SubjectsPage';
import { GradesPage } from '@/pages/admin/GradesPage';
import { TeachersPage } from '@/pages/admin/TeachersPage';
import { ClassesPage } from '@/pages/admin/ClassesPage';
import { StudentsPage } from '@/pages/admin/StudentsPage';
import { PaymentTypesPage } from '@/pages/admin/PaymentTypesPage';
import { ClassFeesPage } from '@/pages/admin/ClassFeesPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { TeacherDashboard } from '@/pages/teacher/TeacherDashboard';
import { TeacherClassesPage } from '@/pages/teacher/TeacherClassesPage';
import { TeacherClassDetailPage } from '@/pages/teacher/TeacherClassDetailPage';
import { TeacherStudentsPage } from '@/pages/teacher/TeacherStudentsPage';
import { TeacherPaymentsPage } from '@/pages/teacher/TeacherPaymentsPage';
import { TeacherReportsPage } from '@/pages/teacher/TeacherReportsPage';
import { StudentDashboard } from '@/pages/student/StudentDashboard';
import { StudentClassesPage } from '@/pages/student/StudentClassesPage';
import { StudentPaymentsPage } from '@/pages/student/StudentPaymentsPage';
import { StudentIdCardPage } from '@/pages/student/StudentIdCardPage';
import { UserRole } from '@/types';

const FullScreenLoader: React.FC = () => (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F9F7]">
        <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-bold uppercase tracking-widest text-dark-muted">Loading Instivra...</span>
        </div>
    </div>
);

function homeRouteForRole(role: UserRole): string {
    if (role === 'super_admin') return '/super-admin/dashboard';
    if (role === 'admin' || role === 'admin_assistant') return '/admin/dashboard';
    if (role === 'teacher') return '/teacher/dashboard';
    if (role === 'student') return '/student/dashboard';
    return '/login';
}

const RoleRoute: React.FC<{ roles: UserRole[]; bare?: boolean; redirectTo?: string; children: React.ReactNode }> = ({
    roles,
    bare = false,
    redirectTo,
    children,
}) => {
    const { user, loading } = useAuth();
    if (loading) return <FullScreenLoader />;
    if (!user) {
        const loginTarget = redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login';
        return <Navigate to={loginTarget} replace />;
    }
    if (!roles.includes(user.role)) {
        return <Navigate to={homeRouteForRole(user.role)} replace />;
    }
    return bare ? <>{children}</> : <PortalLayout>{children}</PortalLayout>;
};

const HomeRedirect: React.FC = () => {
    const { user, loading } = useAuth();
    if (loading) return <FullScreenLoader />;
    if (!user) return <Navigate to="/login" replace />;
    return <Navigate to={homeRouteForRole(user.role)} replace />;
};

export const App: React.FC = () => {
    return (
        <BrowserRouter>
            <ToastProvider>
                <AuthProvider>
                    <Routes>
                        <Route path="/" element={<HomeRedirect />} />
                        <Route path="/login" element={<LoginPage />} />

                        {/* Super Admin Routes */}
                        <Route
                            path="/super-admin/dashboard"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <SuperAdminDashboard />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/submissions"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <SubmissionsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/institutes"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <InstitutesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/institutes/:id"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <InstituteDetailPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/staff"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <StaffManagementPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/oversight"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <OversightPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/users"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <AllUsersPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/super-admin/reports"
                            element={
                                <RoleRoute roles={['super_admin']}>
                                    <SuperAdminReportsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/api-doc"
                            element={
                                <RoleRoute roles={['super_admin']} bare redirectTo="/api-doc">
                                    <ApiDocPage />
                                </RoleRoute>
                            }
                        />

                        {/* Institute Admin & Admin-Assistant Routes */}
                        <Route
                            path="/admin/dashboard"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <AdminDashboard />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/admins"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <InstituteStaffListPage variant="admins" />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/admin-assistants"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <InstituteStaffListPage variant="admin-assistants" />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/subjects"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <SubjectsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/grades"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <GradesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/teachers"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <TeachersPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/classes"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <ClassesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/students"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <StudentsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/payment-types"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <PaymentTypesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/class-fees"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <ClassFeesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/reports"
                            element={
                                <RoleRoute roles={['admin', 'admin_assistant']}>
                                    <AdminReportsPage />
                                </RoleRoute>
                            }
                        />

                        {/* Teacher Portal Routes */}
                        <Route
                            path="/teacher/dashboard"
                            element={
                                <RoleRoute roles={['teacher']}>
                                    <TeacherDashboard />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/teacher/classes"
                            element={
                                <RoleRoute roles={['teacher']}>
                                    <TeacherClassesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/teacher/classes/:id"
                            element={
                                <RoleRoute roles={['teacher']}>
                                    <TeacherClassDetailPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/teacher/students"
                            element={
                                <RoleRoute roles={['teacher']}>
                                    <TeacherStudentsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/teacher/payments"
                            element={
                                <RoleRoute roles={['teacher']}>
                                    <TeacherPaymentsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/teacher/reports"
                            element={
                                <RoleRoute roles={['teacher']}>
                                    <TeacherReportsPage />
                                </RoleRoute>
                            }
                        />

                        {/* Student Portal Routes */}
                        <Route
                            path="/student/dashboard"
                            element={
                                <RoleRoute roles={['student']}>
                                    <StudentDashboard />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/student/classes"
                            element={
                                <RoleRoute roles={['student']}>
                                    <StudentClassesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/student/payments"
                            element={
                                <RoleRoute roles={['student']}>
                                    <StudentPaymentsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/student/id-card"
                            element={
                                <RoleRoute roles={['student']}>
                                    <StudentIdCardPage />
                                </RoleRoute>
                            }
                        />

                        <Route path="*" element={<HomeRedirect />} />
                    </Routes>
                </AuthProvider>
            </ToastProvider>
        </BrowserRouter>
    );
};
