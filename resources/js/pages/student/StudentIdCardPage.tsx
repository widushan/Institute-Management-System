import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ApiEnvelope, Student } from '@/types';
import { StudentIdCard } from '@/components/StudentIdCard';

export const StudentIdCardPage: React.FC = () => {
    const [student, setStudent] = useState<Student | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<ApiEnvelope<Student>>('/student/profile')
            .then((res) => setStudent(res.data.data))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark-forest">My Student ID Card</h1>
                <p className="text-sm text-dark-muted mt-1">
                    Your official digital Student ID Card. You can print it or download a high-resolution PNG copy anytime.
                </p>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
                {loading || !student ? (
                    <div className="py-12 text-center text-sm text-slate-400">Loading your Student ID Card...</div>
                ) : (
                    <StudentIdCard student={student} institute={student.institute} />
                )}
            </div>
        </div>
    );
};
