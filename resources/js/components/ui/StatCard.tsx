import React from 'react';

interface StatCardProps {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    subtext?: string;
    accent?: 'brand' | 'blue' | 'amber' | 'purple' | 'forest';
}

const accentMap = {
    brand: 'bg-brand-50 text-brand-600 border-brand-100',
    blue: 'bg-sky-50 text-sky-600 border-sky-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    forest: 'bg-dark-forest text-brand-300 border-dark-forest',
};

export const StatCard: React.FC<StatCardProps> = ({
    label,
    value,
    icon,
    subtext,
    accent = 'brand',
}) => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between gap-3">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-dark-muted">{label}</p>
                <p className="text-3xl font-extrabold text-dark-forest mt-1.5 tracking-tight">{value}</p>
                {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
            </div>
            <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${accentMap[accent]}`}>
                {icon}
            </div>
        </div>
    </div>
);
