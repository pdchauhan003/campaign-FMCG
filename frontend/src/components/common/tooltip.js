"use client";

import { useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";

/**
 * Portal-based Tooltip that never gets clipped by overflow-hidden tables, cards, or sidebars.
 */
export default function Tooltip({
    content,
    side = "top",
    disabled = false,
    children,
    className = "inline-flex"
}) {
    const triggerRef = useRef(null);
    const [coords, setCoords] = useState(null);

    const show = useCallback(() => {
        if (disabled || !content || !triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const gap = 8;

        let top = rect.top - gap;
        let left = rect.left + rect.width / 2;

        if (side === "bottom") {
            top = rect.bottom + gap;
        } else if (side === "right") {
            top = rect.top + rect.height / 2;
            left = rect.right + gap;
        } else if (side === "left") {
            top = rect.top + rect.height / 2;
            left = rect.left - gap;
        }

        setCoords({ top, left });
    }, [disabled, content, side]);

    const hide = useCallback(() => {
        setCoords(null);
    }, []);

    if (disabled || !content) {
        return children;
    }

    const transformClass =
        side === "bottom"
            ? "-translate-x-1/2"
            : side === "right"
              ? "-translate-y-1/2"
              : side === "left"
                ? "-translate-x-full -translate-y-1/2"
                : "-translate-x-1/2 -translate-y-full";

    return (
        <span
            ref={triggerRef}
            onMouseEnter={show}
            onMouseLeave={hide}
            onFocus={show}
            onBlur={hide}
            className={className}
        >
            {children}
            {coords &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        role="tooltip"
                        style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
                        className={`pointer-events-none fixed z-[9999] ${transformClass} px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shadow-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 animate-fade-in`}
                    >
                        {content}
                    </div>,
                    document.body
                )}
        </span>
    );
}
