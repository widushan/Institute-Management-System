import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    AlertTriangle,
    CheckCircle2,
    X,
    Upload,
    IdCard,
    Receipt,
    User,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { ApiEnvelope, PaymentCardType, SchoolClass, Student } from '@/types';
import { Badge, PaymentTypeBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Combobox } from '@/components/ui/Combobox';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { StudentIdCard } from '@/components/StudentIdCard';

interface EnrollmentRow {
    school_class_id: string | number;
    payment_type: PaymentCardType;
}

interface StudentDuplicateResponse {
    exists: boolean;
    existing_student_name?: string;
    message?: string;
}

const MAX_AVATAR_BYTES = 1024 * 1024; // Strict 1 MB limit
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const StudentsPage: React.FC = () => {
    const { user } = useAuth();
    const toast = useToast();
    const [students, setStudents] = useState<Student[]>([]);
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Student | null>(null);
    const [saving, setSaving] = useState(false);

    // ID Card preview modal
    const [idCardStudent, setIdCardStudent] = useState<Student | null>(null);

    const [form, setForm] = useState({
        full_name: '',
        nic_no: '',
        contact_no: '',
        email: '',
        password: '',
    });

    // Avatar upload state (strict < 1MB)
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [avatarError, setAvatarError] = useState<string | null>(null);
    const [removeAvatar, setRemoveAvatar] = useState(false);

    const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([
        { school_class_id: '', payment_type: 'full_card' },
    ]);

    const [emailConflict, setEmailConflict] = useState<string | null>(null);
    const [emailCheckedOk, setEmailCheckedOk] = useState(false);

    useEffect(() => {
        api.get<ApiEnvelope<SchoolClass[]>>('/admin/classes').then((res) => setClasses(res.data.data));
    }, []);

    const fetchStudents = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<ApiEnvelope<Student[]>>('/admin/students', {
                params: { search: search || undefined },
            });
            setStudents(res.data.data);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    }, [search, toast]);

    useEffect(() => {
        const t = setTimeout(fetchStudents, 200);
        return () => clearTimeout(t);
    }, [fetchStudents]);

    const openCreate = () => {
        setEditing(null);
        setForm({ full_name: '', nic_no: '', contact_no: '', email: '', password: '' });
        setAvatarFile(null);
        setAvatarPreview(null);
        setAvatarError(null);
        setRemoveAvatar(false);
        setEnrollments([{ school_class_id: '', payment_type: 'full_card' }]);
        setEmailConflict(null);
        setEmailCheckedOk(false);
        setModalOpen(true);
    };

    const openEdit = (st: Student) => {
        setEditing(st);
        setForm({
            full_name: st.full_name,
            nic_no: st.nic_no || '',
            contact_no: st.contact_no,
            email: st.email,
            password: '',
        });
        setAvatarFile(null);
        setAvatarPreview(st.avatar_url || null);
        setAvatarError(null);
        setRemoveAvatar(false);
        setEnrollments(
            st.enrollments.length > 0
                ? st.enrollments.map((en) => ({
                      school_class_id: en.school_class_id,
                      payment_type: en.payment_type,
                  }))
                : [{ school_class_id: '', payment_type: 'full_card' }]
        );
        setEmailConflict(null);
        setEmailCheckedOk(false);
        setModalOpen(true);
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        // Reset input value so re-selecting the same file triggers onChange cleanly
        e.target.value = '';
        if (!file) return;

        if (!ALLOWED_MIME_TYPES.includes(file.type)) {
            setAvatarError('Invalid file type. Please upload a JPG, PNG, or WEBP image.');
            return;
        }

        if (file.size > MAX_AVATAR_BYTES) {
            setAvatarError(
                `Selected image is ${formatFileSize(file.size)}. Please choose an image smaller than 1 MB.`
            );
            return;
        }

        setAvatarError(null);
        setAvatarFile(file);
        setRemoveAvatar(false);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleClearAvatar = () => {
        setAvatarFile(null);
        setAvatarPreview(null);
        setAvatarError(null);
        if (editing?.avatar_url) {
            setRemoveAvatar(true);
        }
    };

    const checkEmailDuplicate = async () => {
        const email = form.email.trim();
        if (!email || !email.includes('@')) {
            setEmailConflict(null);
            setEmailCheckedOk(false);
            return;
        }
        try {
            const res = await api.get<ApiEnvelope<StudentDuplicateResponse>>('/admin/students/check-duplicate', {
                params: { email, exclude_id: editing?.id || undefined },
            });
            if (res.data.data.exists) {
                setEmailConflict(
                    res.data.data.message || `Email already exists for student: ${res.data.data.existing_student_name}`
                );
                setEmailCheckedOk(false);
            } else {
                setEmailConflict(null);
                setEmailCheckedOk(true);
            }
        } catch {
            // ignore transient blur errors
        }
    };

    const addEnrollmentRow = () => {
        setEnrollments((prev) => [...prev, { school_class_id: '', payment_type: 'full_card' }]);
    };

    const updateEnrollmentRow = (idx: number, patch: Partial<EnrollmentRow>) => {
        setEnrollments((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
    };

    const removeEnrollmentRow = (idx: number) => {
        setEnrollments((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (emailConflict) {
            toast.error('Please resolve the duplicate email conflict before saving.');
            return;
        }
        if (avatarError) {
            toast.error(avatarError);
            return;
        }
        if (avatarFile && avatarFile.size > MAX_AVATAR_BYTES) {
            toast.error('Student avatar image must be smaller than 1 MB.');
            return;
        }

        const validEnrollments = enrollments
            .filter((r) => r.school_class_id !== '')
            .map((r) => ({
                school_class_id: Number(r.school_class_id),
                payment_type: r.payment_type,
            }));

        if (validEnrollments.length === 0) {
            toast.error('Please select at least one class for this student.');
            return;
        }

        setSaving(true);
        try {
            const fd = new FormData();
            fd.append('full_name', form.full_name.trim());
            if (form.nic_no.trim()) fd.append('nic_no', form.nic_no.trim());
            fd.append('contact_no', form.contact_no.trim());
            fd.append('email', form.email.trim());
            if (form.password) fd.append('password', form.password);
            fd.append('enrollments', JSON.stringify(validEnrollments));
            if (avatarFile) {
                fd.append('avatar', avatarFile);
            } else if (editing && removeAvatar) {
                fd.append('remove_avatar', '1');
            }

            if (editing) {
                await api.post<ApiEnvelope<Student>>(`/admin/students/${editing.id}`, fd);
                toast.success('Student updated successfully.');
                setModalOpen(false);
                fetchStudents();
            } else {
                const res = await api.post<ApiEnvelope<Student>>('/admin/students', fd);
                const createdStudent = res.data.data;
                toast.success('Student registered! Student ID Card generated.');
                setModalOpen(false);
                fetchStudents();
                // Automatically display the newly generated Student ID Card!
                setIdCardStudent(createdStudent);
            }
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (st: Student) => {
        if (!confirm(`Delete student "${st.full_name}" and their login account?`)) return;
        try {
            await api.delete(`/admin/students/${st.id}`);
            toast.success('Student deleted.');
            fetchStudents();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const getFeeDisplay = (classId: string | number, cardType: PaymentCardType): string | null => {
        const cls = classes.find((c) => String(c.id) === String(classId));
        if (!cls?.payment_type) return null;
        const pt = cls.payment_type;
        if (cardType === 'full_card') return `${pt.currency} ${Number(pt.full_card_amount).toLocaleString()}`;
        if (cardType === 'half_card') return `${pt.currency} ${Number(pt.half_card_amount).toLocaleString()}`;
        return `${pt.currency} 0`;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">Students</h1>
                    <p className="text-sm text-dark-muted mt-1">
                        Register students with portrait photos, enroll them into classes, and generate official Student ID Cards.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Student</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search students by name, code, NIC, email, contact..."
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
                                <th className="px-5 py-3.5">Student</th>
                                <th className="px-5 py-3.5">NIC (Optional)</th>
                                <th className="px-5 py-3.5">Email &amp; Contact</th>
                                <th className="px-5 py-3.5">Enrolled Classes &amp; Payment Type</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">Loading...</td></tr>
                            ) : students.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                                        No students added yet. Click "+ Add Student" to register and enroll students.
                                    </td>
                                </tr>
                            ) : (
                                students.map((st) => (
                                    <tr key={st.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                {st.avatar_url ? (
                                                    <img
                                                        src={st.avatar_url}
                                                        alt={st.full_name}
                                                        className="w-10 h-10 rounded-xl object-cover object-top border border-slate-200 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center border border-brand-100 shrink-0">
                                                        {st.full_name
                                                            .split(/\s+/)
                                                            .slice(0, 2)
                                                            .map((p) => p[0])
                                                            .join('')
                                                            .toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-bold text-dark-forest">{st.full_name}</div>
                                                    {st.student_code && (
                                                        <Badge variant="slate" className="mt-1">
                                                            {st.student_code}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 font-mono text-xs text-dark-muted">
                                            {st.nic_no || '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="text-dark-forest">{st.email}</div>
                                            <div className="text-xs text-slate-400">{st.contact_no}</div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {st.enrollments.map((en) => (
                                                    <div
                                                        key={en.id}
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                                                    >
                                                        <span className="font-semibold text-dark-forest">
                                                            {en.school_class?.name}
                                                        </span>
                                                        <PaymentTypeBadge type={en.payment_type} />
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <Link
                                                    to={`/admin/class-fees?studentId=${st.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 hover:bg-brand-100 text-xs font-bold transition-colors"
                                                    title="View Student Fee Payments"
                                                >
                                                    <Receipt className="w-4 h-4" />
                                                    <span>Fees</span>
                                                </Link>
                                                <button
                                                    onClick={() => setIdCardStudent(st)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 text-xs font-bold transition-colors cursor-pointer"
                                                    title="View & Print Student ID Card"
                                                >
                                                    <IdCard className="w-4 h-4" />
                                                    <span>ID Card</span>
                                                </button>
                                                <button
                                                    onClick={() => openEdit(st)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                                    title="Edit Student"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(st)}
                                                    className="p-2 rounded-xl border border-red-100 text-red-500 hover:bg-red-50 cursor-pointer"
                                                    title="Delete Student"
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

            {/* Add / Edit Student Modal */}
            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Student' : 'Add New Student'}
                subtitle="Upload a student portrait photo (max 1 MB) and enroll the student in one or multiple classes."
                size="xl"
            >
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Student Avatar Upload (< 1 MB) */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row items-center gap-4">
                        <div className="w-20 h-24 rounded-2xl bg-white border-2 border-dashed border-slate-300 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                            {avatarPreview ? (
                                <img
                                    src={avatarPreview}
                                    alt="Student Avatar Preview"
                                    className="w-full h-full object-cover object-top"
                                />
                            ) : (
                                <User className="w-8 h-8 text-slate-300" />
                            )}
                        </div>
                        <div className="flex-1 text-center sm:text-left space-y-1.5">
                            <div className="text-xs font-bold text-dark-forest uppercase tracking-wider">
                                Student Avatar Photo <span className="text-slate-400 font-normal">(Used on Student ID Card)</span>
                            </div>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-300 text-brand-700 hover:bg-brand-50 text-xs font-bold shadow-xs cursor-pointer transition-colors">
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>{avatarPreview ? 'Change Photo' : 'Upload Photo'}</span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handleAvatarChange}
                                        className="hidden"
                                    />
                                </label>
                                {avatarPreview && (
                                    <button
                                        type="button"
                                        onClick={handleClearAvatar}
                                        className="px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                                    >
                                        Remove
                                    </button>
                                )}
                                {avatarFile && (
                                    <Badge variant="emerald">
                                        {avatarFile.name} ({formatFileSize(avatarFile.size)})
                                    </Badge>
                                )}
                            </div>
                            <p className="text-[11px] text-dark-muted">
                                Accepted: JPG, PNG, WEBP · Strict maximum size: <strong>1 MB</strong>
                            </p>
                            {avatarError && (
                                <div className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-1.5 font-medium">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{avatarError}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-dark-forest mb-1">Student Full Name *</label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Kavindi Fernando"
                                value={form.full_name}
                                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">
                                NIC No <span className="text-slate-400 font-normal">(Optional)</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Optional"
                                value={form.nic_no}
                                onChange={(e) => setForm({ ...form, nic_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Contact No *</label>
                            <input
                                type="text"
                                required
                                placeholder="+94 71 234 5678"
                                value={form.contact_no}
                                onChange={(e) => setForm({ ...form, contact_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        {/* Email with instant onBlur duplicate check */}
                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">Login Email *</label>
                            <input
                                type="email"
                                required
                                placeholder="student@example.com"
                                value={form.email}
                                onChange={(e) => {
                                    setForm({ ...form, email: e.target.value });
                                    setEmailConflict(null);
                                    setEmailCheckedOk(false);
                                }}
                                onBlur={checkEmailDuplicate}
                                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                                    emailConflict
                                        ? 'border-red-400 bg-red-50/40 ring-2 ring-red-100'
                                        : 'border-slate-200 focus:border-brand-500'
                                }`}
                            />
                            {emailConflict && (
                                <div className="mt-1.5 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 font-medium">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{emailConflict}</span>
                                </div>
                            )}
                            {emailCheckedOk && !emailConflict && (
                                <div className="mt-1 text-[11px] text-brand-600 flex items-center gap-1 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Email available
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-dark-forest mb-1">
                                Password {editing ? '(optional)' : '* (min 8 chars)'}
                            </label>
                            <PasswordInput
                                required={!editing}
                                minLength={8}
                                placeholder="••••••••"
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                className="w-full py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    </div>

                    {/* Multi-Class Enrollment Section */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wider text-dark-forest">
                                    Class Enrollments &amp; Payment Type *
                                </h3>
                                <p className="text-[11px] text-dark-muted">
                                    Search and select classes, then assign Full Card, Half Card, or Free Card for each class.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            {enrollments.map((row, idx) => {
                                const selectedElsewhere = new Set(
                                    enrollments
                                        .filter((_, i) => i !== idx && enrollments[i].school_class_id !== '')
                                        .map((r) => String(r.school_class_id))
                                );
                                const feeDisplay = row.school_class_id
                                    ? getFeeDisplay(row.school_class_id, row.payment_type)
                                    : null;

                                return (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start bg-white p-3 rounded-xl border border-slate-200"
                                    >
                                        <div className="sm:col-span-7">
                                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                                Class #{idx + 1}
                                            </label>
                                            <Combobox
                                                options={classes.map((c) => ({
                                                    value: c.id,
                                                    label: c.name,
                                                    sublabel: c.payment_type
                                                        ? `Full: ${c.payment_type.currency} ${Number(c.payment_type.full_card_amount).toLocaleString()} | Half: ${c.payment_type.currency} ${Number(c.payment_type.half_card_amount).toLocaleString()}`
                                                        : 'Payment fee not configured yet',
                                                    disabled: selectedElsewhere.has(String(c.id)),
                                                }))}
                                                value={row.school_class_id}
                                                onChange={(val) =>
                                                    updateEnrollmentRow(idx, { school_class_id: val })
                                                }
                                                placeholder="Type class name to search..."
                                                searchPlaceholder="Search class..."
                                            />
                                        </div>

                                        <div className="sm:col-span-4">
                                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                                Payment Type {feeDisplay ? `(${feeDisplay})` : ''}
                                            </label>
                                            <select
                                                value={row.payment_type}
                                                onChange={(e) =>
                                                    updateEnrollmentRow(idx, {
                                                        payment_type: e.target.value as PaymentCardType,
                                                    })
                                                }
                                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-500"
                                            >
                                                <option value="full_card">Full Card</option>
                                                <option value="half_card">Half Card</option>
                                                <option value="free_card">Free Card (0)</option>
                                            </select>
                                        </div>

                                        <div className="sm:col-span-1 flex sm:justify-end sm:pt-6">
                                            {enrollments.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeEnrollmentRow(idx)}
                                                    className="p-2 rounded-xl text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                                                    title="Remove Class"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={addEnrollmentRow}
                            disabled={enrollments.length >= classes.length && classes.length > 0}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-brand-300 text-brand-700 hover:bg-brand-50 disabled:opacity-50 text-xs font-bold transition-colors cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add Class</span>
                        </button>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !!emailConflict || !!avatarError}
                            className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-brand-500/20 cursor-pointer"
                        >
                            {saving ? 'Saving...' : editing ? 'Update Student' : 'Register Student & Build ID'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Student ID Card Modal */}
            <Modal
                open={!!idCardStudent}
                onClose={() => setIdCardStudent(null)}
                title="Student ID Card"
                subtitle={
                    idCardStudent
                        ? `${idCardStudent.full_name} · ${idCardStudent.student_code || ''}`
                        : undefined
                }
                size="lg"
            >
                {idCardStudent && (
                    <StudentIdCard
                        student={idCardStudent}
                        institute={idCardStudent.institute || user?.institute}
                    />
                )}
            </Modal>
        </div>
    );
};
