"use client";

import { useEffect, useRef, useState } from "react";

// Smoothly animates numeric values with an ease-out curve
export default function CountUp({ to = 0, duration = 650, suffix = "" }) {
    const target = Number(to) || 0;
    const [displayValue, setDisplayValue] = useState(target);
    const previousRef = useRef(0);

    useEffect(() => {
        const startValue = previousRef.current;
        if (startValue === target) {
            setDisplayValue(target);
            return;
        }

        let frameId = 0;
        const startTime = performance.now();

        const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Cubic ease-out for a natural finish
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(startValue + (target - startValue) * eased);
            setDisplayValue(current);

            if (progress < 1) {
                frameId = requestAnimationFrame(step);
            } else {
                previousRef.current = target;
            }
        };

        frameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frameId);
    }, [target, duration]);

    return (
        <>
            {displayValue.toLocaleString()}
            {suffix}
        </>
    );
}
