"use client";

import Tooltip from "@/components/common/tooltip";

/**
 * Centralized search input with search icon and clear button.
 */
export default function SearchInput({
    value = "",
    onChange,
    placeholder = "Search...",
    className = "w-full sm:w-56"
}) {
    return (
        <div className={`relative flex items-center ${className}`}>
            <svg
                className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
            </svg>

            <input
                type="text"
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder={placeholder}
                className="w-full border border-slate-300 rounded-lg pl-9 pr-8 py-1.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
            />

            {value && (
                <Tooltip content="Clear search" side="top" className="absolute right-2 inline-flex">
                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => onChange?.("")}
                        className="text-xs text-slate-400 hover:text-slate-700 px-1 cursor-pointer"
                    >
                        ✕
                    </button>
                </Tooltip>
            )}
        </div>
    );
}
