"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/**
 * Centralized confirmation dialog for destructive or important actions.
 */
export default function ConfirmDialog({
    open,
    title = "Are you sure?",
    message = "This action cannot be undone.",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    variant = "danger",
    loading = false,
    onConfirm,
    onCancel
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === "Escape" && !loading) onCancel?.();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, loading, onCancel]);

    if (!open || typeof document === "undefined") return null;

    const confirmClasses =
        variant === "danger"
            ? "bg-red-600 hover:bg-red-700 text-white"
            : "bg-blue-600 hover:bg-blue-700 text-white";

    return createPortal(
        <div
            onClick={() => !loading && onCancel?.()}
            className="fixed inset-0 z-[9995] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xl p-5 space-y-4 animate-modal-in"
            >
                <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{message}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onCancel}
                        className="px-3.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onConfirm}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg disabled:opacity-50 cursor-pointer transition-colors ${confirmClasses}`}
                    >
                        {loading ? "Processing..." : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
