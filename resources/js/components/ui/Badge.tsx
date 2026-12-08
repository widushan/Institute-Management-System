import React from 'react';

type BadgeVariant = 'emerald' | 'amber' | 'red' | 'blue' | 'purple' | 'slate' | 'forest';

const variantStyles: Record<BadgeVariant, string> = {
    emerald: 'bg-brand-50 text-brand-700 border-brand-200/80',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/80',
    red: 'bg-red-50 text-red-700 border-red-200/80',
    blue: 'bg-sky-50 text-sky-700 border-sky-200/80',
    purple: 'bg-purple-50 text-purple-700 border-purple-200/80',
    slate: 'bg-slate-100 text-slate-600 border-slate-200/80',
    forest: 'bg-dark-forest text-brand-200 border-dark-forest',
};

export const Badge: React.FC<{
    children: React.ReactNode;
    variant?: BadgeVariant;
    className?: string;
}> = ({ children, variant = 'slate', className = '' }) => (
    <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${variantStyles[variant]} ${className}`}
    >
        {children}
    </span>
);

export const PaymentTypeBadge: React.FC<{ type: string }> = ({ type }) => {
    if (type === 'full_card') return <Badge variant="emerald">Full Card</Badge>;
    if (type === 'half_card') return <Badge variant="amber">Half Card</Badge>;
    if (type === 'free_card') return <Badge variant="blue">Free Card</Badge>;
    return <Badge variant="slate">{type}</Badge>;
};
