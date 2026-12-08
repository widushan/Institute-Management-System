import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface ComboboxOption {
    value: string | number;
    label: string;
    sublabel?: string;
    disabled?: boolean;
}

interface ComboboxProps {
    options: ComboboxOption[];
    value: string | number | '' | null;
    onChange: (value: string | number | '') => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    disabled?: boolean;
    clearable?: boolean;
    error?: string;
}

export const Combobox: React.FC<ComboboxProps> = ({
    options,
    value,
    onChange,
    placeholder = 'Select an option...',
    searchPlaceholder = 'Type to search...',
    emptyText = 'No matching options found',
    disabled = false,
    clearable = false,
    error,
}) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const selected = useMemo(
        () => options.find((opt) => String(opt.value) === String(value)),
        [options, value]
    );

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q) ||
                (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
        );
    }, [options, query]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 20);
        } else {
            setQuery('');
        }
    }, [open]);

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                disabled={disabled}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left text-sm transition-all bg-white ${
                    error
                        ? 'border-red-400 ring-2 ring-red-100'
                        : open
                        ? 'border-brand-500 ring-2 ring-brand-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                } ${disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : 'cursor-pointer'}`}
            >
                <span className={`truncate ${selected ? 'text-dark-forest font-medium' : 'text-slate-400'}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                    {clearable && selected && !disabled && (
                        <span
                            role="button"
                            tabIndex={-1}
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                            }}
                            className="p-0.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-3.5 h-3.5" />
                        </span>
                    )}
                    <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                </div>
            </button>

            {open && (
                <div className="absolute z-40 mt-1.5 w-full rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-slate-100 flex items-center gap-2 bg-slate-50/70">
                        <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full text-sm bg-transparent focus:outline-none text-dark-forest placeholder:text-slate-400 py-1"
                        />
                    </div>
                    <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                        {filtered.length === 0 ? (
                            <div className="px-3 py-4 text-center text-xs text-slate-400">{emptyText}</div>
                        ) : (
                            filtered.map((opt) => {
                                const isSelected = String(opt.value) === String(value);
                                return (
                                    <button
                                        key={String(opt.value)}
                                        type="button"
                                        disabled={opt.disabled}
                                        onClick={() => {
                                            onChange(opt.value);
                                            setOpen(false);
                                        }}
                                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors ${
                                            opt.disabled
                                                ? 'opacity-45 cursor-not-allowed'
                                                : isSelected
                                                ? 'bg-brand-50 text-brand-800 font-semibold'
                                                : 'text-dark-forest hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate">{opt.label}</div>
                                            {opt.sublabel && (
                                                <div className="text-[11px] text-slate-400 truncate">
                                                    {opt.sublabel}
                                                </div>
                                            )}
                                        </div>
                                        {isSelected && <Check className="w-4 h-4 text-brand-600 shrink-0" />}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
        </div>
    );
};
