"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Tooltip from "@/components/common/tooltip";

/**
 * Centralized portal modal with backdrop, Escape close, and animated open/close.
 */
export default function Modal({
    open,
    isClosing = false,
    title,
    subtitle,
    onClose,
    maxWidthClass = "max-w-3xl",
    bodyRef,
    onScrollEnd,
    children
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open || typeof document === "undefined") return null;

    return createPortal(
        <div
            onClick={onClose}
            className={`fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 ${
                isClosing ? "animate-fade-out" : "animate-fade-in"
            }`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`bg-white border border-slate-200 rounded-xl shadow-lg w-full ${maxWidthClass} max-h-[85vh] flex flex-col transform-gpu ${
                    isClosing ? "animate-modal-out" : "animate-modal-in"
                }`}
            >
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
                    <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 truncate">{title}</h3>
                        {subtitle && <p className="text-xs text-slate-500 truncate mt-0.5">{subtitle}</p>}
                    </div>
                    <Tooltip content="Close" side="left">
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close modal"
                            className="p-1.5 border border-slate-200 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:scale-95 transition-all cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18 6L6 18" />
                                <path d="M6 6l12 12" />
                            </svg>
                        </button>
                    </Tooltip>
                </div>

                <div
                    ref={bodyRef}
                    onScroll={
                        onScrollEnd
                            ? (e) => {
                                  const el = e.currentTarget;
                                  if (el.scrollHeight - el.scrollTop - el.clientHeight < 160) {
                                      onScrollEnd();
                                  }
                              }
                            : undefined
                    }
                    className="overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar flex-1 min-h-0"
                >
                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
}
