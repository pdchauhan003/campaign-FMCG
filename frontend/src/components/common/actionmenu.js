"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Tooltip from "@/components/common/tooltip";

/**
 * Centralized portal-based 3-dot action menu.
 * Renders into document.body so it never clips inside overflow-hidden tables or cards.
 */
export default function ActionMenu({
    items = [],
    ariaLabel = "More actions",
    tooltip = "Show more actions",
    buttonClassName = "px-2.5 py-1 text-base leading-none border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
}) {
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    const [menuPos, setMenuPos] = useState(null);

    const close = useCallback(() => setMenuPos(null), []);

    const toggle = useCallback(
        (e) => {
            e?.stopPropagation?.();
            if (menuPos) {
                setMenuPos(null);
                return;
            }
            if (!btnRef.current) return;
            const rect = btnRef.current.getBoundingClientRect();
            const estimatedHeight = Math.max(80, items.length * 34 + 12);
            const openUp = window.innerHeight - rect.bottom < estimatedHeight;
            setMenuPos({
                top: openUp ? rect.top - 6 : rect.bottom + 6,
                right: Math.max(12, window.innerWidth - rect.right),
                openUp
            });
        },
        [menuPos, items.length]
    );

    useEffect(() => {
        if (!menuPos) return;

        const handleOutside = (e) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target) &&
                btnRef.current &&
                !btnRef.current.contains(e.target)
            ) {
                close();
            }
        };

        const handleEscape = (e) => {
            if (e.key === "Escape") close();
        };

        const handleScroll = () => close();

        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleEscape);
        window.addEventListener("scroll", handleScroll, true);

        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleEscape);
            window.removeEventListener("scroll", handleScroll, true);
        };
    }, [menuPos, close]);

    return (
        <>
            <Tooltip content={tooltip} side="left">
                <button
                    ref={btnRef}
                    type="button"
                    aria-label={ariaLabel}
                    aria-expanded={Boolean(menuPos)}
                    onClick={toggle}
                    className={buttonClassName}
                >
                    ⋮
                </button>
            </Tooltip>

            {menuPos &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        ref={menuRef}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            position: "fixed",
                            top: menuPos.top,
                            right: menuPos.right,
                            transform: menuPos.openUp ? "translateY(-100%)" : "none"
                        }}
                        className="z-[9990] w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 text-left animate-dropdown-in"
                    >
                        {items.map((item, idx) => (
                            <button
                                key={item.key || idx}
                                type="button"
                                disabled={item.disabled}
                                onClick={() => {
                                    close();
                                    item.onClick?.();
                                }}
                                className={`block w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer disabled:opacity-50 ${
                                    item.danger
                                        ? "text-red-600 hover:bg-red-50"
                                        : "text-slate-800 hover:bg-blue-50 hover:text-blue-700"
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>,
                    document.body
                )}
        </>
    );
}
