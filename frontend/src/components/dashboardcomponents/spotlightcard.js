"use client";

import { useRef, useState } from "react";
import { useTheme } from "@/context/themeprovider";

// Interactive card with a smooth cursor-following radial spotlight (React Bits style)
export default function SpotlightCard({
    children,
    className = "",
    spotlightColor,
}) {
    const cardRef = useRef(null);
    const { isDark } = useTheme();
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [opacity, setOpacity] = useState(0);

    // Subtle Midnight Plum / Lavender glow that blends with the theme in both modes
    const activeColor =
        spotlightColor ||
        (isDark ? "rgba(167, 139, 250, 0.18)" : "rgba(38, 30, 63, 0.13)");

    const handleMouseMove = (event) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        setPosition({
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        });
    };

    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setOpacity(1)}
            onMouseLeave={() => setOpacity(0)}
            className={`relative overflow-hidden bg-white border border-slate-200 rounded-xl pro-card ${className}`}
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px transition-opacity duration-300"
                style={{
                    opacity,
                    background: `radial-gradient(280px circle at ${position.x}px ${position.y}px, ${activeColor}, transparent 75%)`,
                }}
            />
            <div className="relative z-10">{children}</div>
        </div>
    );
}
