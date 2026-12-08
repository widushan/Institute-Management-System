import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    leftIcon?: React.ReactNode;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
    leftIcon,
    className = '',
    ...props
}) => {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            {leftIcon && (
                <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    {leftIcon}
                </div>
            )}
            <input
                {...props}
                type={visible ? 'text' : 'password'}
                className={`${leftIcon ? 'pl-10' : 'px-3.5'} pr-10 ${className}`}
            />
            <button
                type="button"
                tabIndex={-1}
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-dark-forest hover:bg-slate-100 transition-colors cursor-pointer"
            >
                {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
        </div>
    );
};
