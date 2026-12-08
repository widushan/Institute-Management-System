import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
    id: number;
    message: string;
    variant: ToastVariant;
}

interface ToastContextValue {
    toast: (message: string, variant?: ToastVariant) => void;
    success: (message: string) => void;
    error: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [items, setItems] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: number) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const toast = useCallback((message: string, variant: ToastVariant = 'info') => {
        const id = Date.now() + Math.random();
        setItems((prev) => [...prev, { id, message, variant }]);
        setTimeout(() => dismiss(id), 4500);
    }, [dismiss]);

    const success = useCallback((message: string) => toast(message, 'success'), [toast]);
    const error = useCallback((message: string) => toast(message, 'error'), [toast]);

    return (
        <ToastContext.Provider value={{ toast, success, error }}>
            {children}
            <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0">
                {items.map((item) => (
                    <div
                        key={item.id}
                        className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl shadow-lg border text-sm font-medium transition-all ${
                            item.variant === 'success'
                                ? 'bg-white border-brand-200 text-dark-forest'
                                : item.variant === 'error'
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : 'bg-white border-slate-200 text-dark-forest'
                        }`}
                    >
                        {item.variant === 'success' && <CheckCircle2 className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />}
                        {item.variant === 'error' && <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />}
                        {item.variant === 'info' && <Info className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />}
                        <span className="flex-1 leading-snug">{item.message}</span>
                        <button
                            onClick={() => dismiss(item.id)}
                            className="text-slate-400 hover:text-slate-600 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
}
