import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Lock,
    Mail,
    ArrowRight,
    AlertCircle,
    CalendarDays,
    UserCheck,
    Wallet,
    GraduationCap,
    ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { extractApiError } from '@/lib/api';
import { PasswordInput } from '@/components/ui/PasswordInput';

const FEATURES = [
    { icon: CalendarDays, label: 'Classes & timetables' },
    { icon: UserCheck, label: 'Attendance' },
    { icon: Wallet, label: 'Fees & payments' },
    { icon: GraduationCap, label: 'Students & results' },
];

export const LoginPage: React.FC = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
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
            const redirectParam = searchParams.get('redirect');
            const isSafeInternalRedirect =
                redirectParam !== null &&
                redirectParam.startsWith('/') &&
                !redirectParam.startsWith('//') &&
                !redirectParam.startsWith('/login');

            if (user.role === 'super_admin') {
                navigate(isSafeInternalRedirect ? redirectParam : '/super-admin/dashboard', { replace: true });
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

    const currentYear = new Date().getFullYear();

    return (
        <div className="min-h-screen flex bg-[#F1FAF6]">
            {/* Local keyframes (respects reduced motion) */}
            <style>{`
                @keyframes login-float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-10px); }
                }
                .login-float { animation: login-float 7s ease-in-out infinite; }
                .login-float-slow { animation: login-float 9s ease-in-out infinite reverse; }
                @media (prefers-reduced-motion: reduce) {
                    .login-float, .login-float-slow { animation: none; }
                }
            `}</style>

            {/* ───────────── LEFT: Full-bleed image showcase ───────────── */}
            <div className="hidden lg:flex lg:w-[54%] relative overflow-hidden bg-dark-forest text-white flex-col justify-between items-center text-center p-10 xl:p-14">
                {/* Background image — anchored bottom-center/right */}
                <img
                    src="/images/login-bg.png"
                    alt=""
                    aria-hidden="true"
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[94%] w-auto max-w-none object-contain object-bottom opacity-30 select-none pointer-events-none"
                />

                {/* Gradient overlays for crisp readability */}
                <div className="absolute inset-0 bg-gradient-to-b from-dark-forest/95 via-dark-forest/65 to-dark-forest/95 pointer-events-none" />
                <div className="absolute left-1/2 top-1/3 -translate-x-1/2 w-[460px] h-[460px] rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
                <div
                    className="absolute inset-0 opacity-[0.05] pointer-events-none"
                    style={{
                        backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
                        backgroundSize: '28px 28px',
                    }}
                />

                {/* Centered Main Content: Headline + Subtitle + Glass Feature Chips */}
                <div className="relative z-10 flex-1 flex flex-col items-center justify-center max-w-lg w-full space-y-10">
                    <div className="space-y-4">
                        <h1 className="font-serif text-4xl xl:text-[46px] font-bold leading-[1.14] tracking-tight text-white">
                            Manage every institute, class, teacher, and student{' '}
                            <span className="text-brand-400">with clarity.</span>
                        </h1>
                        <p className="text-sm xl:text-[15px] text-brand-100/80 leading-relaxed max-w-md mx-auto">
                            One sign-in for every role. Pick up right where your workspace left off.
                        </p>
                    </div>

                    {/* Glass feature chips */}
                    <div className="w-full max-w-[27rem]">
                        <div className="grid grid-cols-2 gap-3 text-left">
                            {FEATURES.map(({ icon: Icon, label }) => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.08] backdrop-blur-md px-4 py-3.5 shadow-sm"
                                >
                                    <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-500/25 text-brand-300 shrink-0">
                                        <Icon className="w-[18px] h-[18px]" />
                                    </span>
                                    <span className="text-[13px] font-medium text-white/95 leading-tight">{label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Centered Footer */}
                <div className="relative z-10 w-full mt-8 pt-4 border-t border-white/10 space-y-1 text-xs text-brand-200/60 text-center">
                    <p>© {currentYear} Instivra Education Technologies. All rights reserved.</p>
                    <p>
                        Developed by{' '}
                        <a
                            href="https://pasindu-widushan.vercel.app/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-200/80 hover:text-brand-300 transition-colors"
                        >
                            PASINDU K.W
                        </a>
                    </p>
                </div>
            </div>

            {/* ───────────── RIGHT: Layered form panel ───────────── */}
            <div className="flex-1 relative overflow-hidden flex flex-col items-center justify-center p-6 sm:p-10">
                {/* Background: soft mesh + dot grid + rings */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#E6F7EF] via-white to-[#EAF8F2] pointer-events-none" />
                <div
                    className="absolute inset-0 opacity-[0.5] pointer-events-none"
                    style={{
                        backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(16,185,129,0.18) 1px, transparent 0)',
                        backgroundSize: '22px 22px',
                        maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
                        WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
                    }}
                />
                <div className="absolute -top-28 -right-28 w-96 h-96 rounded-full bg-brand-300/30 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-28 -left-28 w-96 h-96 rounded-full bg-brand-200/50 blur-3xl pointer-events-none" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] rounded-full border border-brand-200/60 pointer-events-none" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[860px] h-[860px] rounded-full border border-brand-200/35 pointer-events-none" />





                {/* Mobile-only brand strip */}
                <div className="lg:hidden relative z-10 w-full max-w-md mb-6 rounded-2xl bg-dark-forest text-white px-5 py-4 overflow-hidden">
                    <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-brand-500/30 blur-2xl" />
                    <p className="relative font-serif text-lg font-bold leading-snug">
                        Every institute, class, teacher, and student — <span className="text-brand-400">with clarity.</span>
                    </p>
                </div>

                {/* Form card with gradient ring */}
                <div className="w-full max-w-md relative z-10">
                    <div className="rounded-[28px] p-[1.5px] bg-gradient-to-br from-brand-300/80 via-white to-brand-500/50 shadow-2xl shadow-dark-forest/10">
                        <div className="rounded-[26px] bg-white/95 backdrop-blur-md p-8 sm:p-10">
                            {/* Brand logo (unclipped, full gold emblem & wordmark) */}
                            <div className="flex justify-center mb-4">
                                <img
                                    src="/images/instivra-logo.png"
                                    alt="Instivra — Smart Institute Management"
                                    className="h-24 sm:h-28 -my-3 w-auto object-contain"
                                />
                            </div>

                            <div className="text-center mb-7">
                                <h2 className="font-serif text-2xl sm:text-[26px] font-bold text-dark-forest">
                                    Welcome back
                                </h2>
                                <p className="text-sm text-dark-muted mt-1">
                                    Sign in to your Instivra management workspace.
                                </p>
                            </div>

                            {error && (
                                <div
                                    role="alert"
                                    className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
                                >
                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="login-email"
                                        className="text-xs font-semibold text-dark-forest"
                                    >
                                        Email address
                                    </label>
                                    <div className="relative group">
                                        <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-brand-500 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                                        <input
                                            id="login-email"
                                            type="email"
                                            required
                                            autoComplete="email"
                                            placeholder="you@instivra.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15 focus:border-brand-500 text-sm text-dark-forest transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-dark-forest">Password</label>
                                    <PasswordInput
                                        required
                                        autoComplete="current-password"
                                        placeholder="••••••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        leftIcon={<Lock className="w-4 h-4" />}
                                        className="w-full py-3 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15 focus:border-brand-500 text-sm text-dark-forest transition-all"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="group w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-600 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-brand-500/25 hover:shadow-xl hover:shadow-brand-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30"
                                >
                                    {submitting ? (
                                        <>
                                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Signing in...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Sign In to Workspace</span>
                                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                                        </>
                                    )}
                                </button>
                            </form>


                        </div>
                    </div>

                    <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-dark-muted">
                        <ShieldCheck className="w-3.5 h-3.5 text-brand-500" />
                        Access is limited to accounts created by your institute.
                    </p>

                    {/* Mobile footer credit */}
                    <div className="lg:hidden mt-6 text-center space-y-1 text-xs text-dark-muted/75">
                        <p>© {currentYear} Instivra Education Technologies. All rights reserved.</p>
                        <p>
                            Developed by{' '}
                            <a
                                href="https://pasindu-widushan.vercel.app/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-dark-forest/80 hover:text-brand-600 transition-colors"
                            >
                                PASINDU K.W
                            </a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};