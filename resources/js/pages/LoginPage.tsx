import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { extractApiError } from '@/lib/api';
import { PasswordInput } from '@/components/ui/PasswordInput';

export const LoginPage: React.FC = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            const user = await login(email, password);
            if (user.role === 'super_admin') {
                navigate('/super-admin/dashboard', { replace: true });
            } else if (user.role === 'admin' || user.role === 'admin_assistant') {
                navigate('/admin/dashboard', { replace: true });
            } else if (user.role === 'teacher') {
                navigate('/teacher/dashboard', { replace: true });
            } else if (user.role === 'student') {
                navigate('/student/dashboard', { replace: true });
            } else {
                navigate('/login', { replace: true });
            }
        } catch (err) {
            setError(extractApiError(err, 'Invalid credentials. Please check your email and password.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-gradient-to-br from-[#E8F8F1] via-white to-[#F4F9F6]">
            {/* Left Showcase Panel */}
            <div className="hidden lg:flex lg:w-[46%] bg-dark-forest text-white p-12 flex-col justify-between relative overflow-hidden">
                <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
                <div className="absolute -left-20 -bottom-24 w-80 h-80 rounded-full bg-brand-400/15 blur-3xl pointer-events-none" />

                <div className="relative z-10">
                    <div className="inline-flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-brand-500 flex items-center justify-center font-serif font-bold text-2xl text-white shadow-lg shadow-brand-500/30">
                            I
                        </div>
                        <div>
                            <div className="font-serif text-2xl font-bold tracking-tight">Instivra</div>
                            <div className="text-xs text-brand-300/80 font-medium">Class Management Platform</div>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 space-y-6 max-w-md">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 text-brand-300 text-xs font-semibold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Sanctum Token-Secured Multi-Tenant Portal</span>
                    </div>
                    <h1 className="font-serif text-4xl font-bold leading-tight">
                        Manage every institute, class, teacher, and student with clarity.
                    </h1>
                    <p className="text-sm text-brand-100/75 leading-relaxed">
                        Sign in using your Super Admin, Institute Admin, Admin-Assistant, Teacher, or Student credentials to access your dedicated workspace.
                    </p>
                </div>

                <div className="relative z-10 text-xs text-brand-200/60">
                    © {new Date().getFullYear()} Instivra Education Technologies. All rights reserved.
                </div>
            </div>

            {/* Right Login Form */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
                <div className="w-full max-w-md">
                    <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
                        <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center font-serif font-bold text-xl text-white">
                            I
                        </div>
                        <span className="font-serif text-2xl font-bold text-dark-forest">Instivra</span>
                    </div>

                    <div className="bg-white rounded-3xl border border-brand-100 shadow-xl shadow-dark-forest/5 p-8 sm:p-10">
                        <div className="mb-7">
                            <h2 className="font-serif text-2xl font-bold text-dark-forest">Welcome back</h2>
                            <p className="text-sm text-dark-muted mt-1">
                                Sign in to your Instivra management workspace.
                            </p>
                        </div>

                        {error && (
                            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-dark-forest">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                                    <input
                                        type="email"
                                        required
                                        autoComplete="email"
                                        placeholder="you@instivra.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm text-dark-forest"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-dark-forest">
                                    Password
                                </label>
                                <PasswordInput
                                    required
                                    autoComplete="current-password"
                                    placeholder="••••••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    leftIcon={<Lock className="w-4 h-4" />}
                                    className="w-full py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm text-dark-forest"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-3.5 px-6 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {submitting ? (
                                    <>
                                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Signing in...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Sign In to Workspace</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};
