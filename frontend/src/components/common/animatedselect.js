"use client";

import { useState, useRef, useEffect } from "react";

/**
 * Reusable Animated Selectbar with smooth open/close transition and Light/Dark support.
 * Supports options as strings or { value, label } objects.
 */
export default function AnimatedSelect({
    value,
    onChange,
    options = [],
    placeholder = "Select...",
    disabled = false,
    className = ""
}) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const normalized = options.map((opt) =>
        typeof opt === "object" && opt !== null
            ? { value: opt.value, label: opt.label }
            : { value: opt, label: String(opt) }
    );

    const selected = normalized.find((o) => String(o.value) === String(value));

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const handleSelect = (val) => {
        setOpen(false);
        if (onChange) {
            onChange({ target: { value: val } });
        }
    };

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <button
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 hover:border-blue-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:opacity-50 transition-all cursor-pointer ${
                    open ? "border-blue-600 ring-2 ring-blue-100" : ""
                }`}
            >
                <span className={`truncate ${selected ? "text-slate-900" : "text-slate-400"}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <svg
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        open ? "rotate-180 text-blue-600" : ""
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {open && (
                <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 max-h-60 overflow-y-auto no-scrollbar animate-dropdown-in">
                    {normalized.map((opt) => {
                        const isSelected = String(opt.value) === String(value);
                        return (
                            <button
                                key={String(opt.value)}
                                type="button"
                                onClick={() => handleSelect(opt.value)}
                                className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors cursor-pointer ${
                                    isSelected
                                        ? "bg-blue-50 text-blue-700 font-medium"
                                        : "text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                                }`}
                            >
                                <span className="truncate">{opt.label}</span>
                                {isSelected && <span className="text-blue-600 text-xs">✓</span>}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
