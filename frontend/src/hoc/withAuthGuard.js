"use client";

import { memo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/authprovider";
import { PageSkeleton } from "@/components/common/skeletons";

/**
 * Higher-Order Component that protects a client component behind authentication
 * and optional admin role verification, preventing premature data fetching.
 */
export default function withAuthGuard(WrappedComponent, options = {}) {
    const { requireAdmin = false } = options;
    const MemoizedComponent = memo(WrappedComponent);

    function AuthGuardedComponent(props) {
        const router = useRouter();
        const { user, loading } = useAuth();

        useEffect(() => {
            if (!loading && !user) {
                if (typeof window !== "undefined") {
                    window.location.replace("/login?logout=1");
                } else {
                    router.replace("/login?logout=1");
                }
                return;
            }
            if (!loading && user && requireAdmin && user.role !== "admin") {
                router.replace("/");
            }
        }, [loading, user, router]);

        if (loading || !user) {
            return <PageSkeleton />;
        }

        if (requireAdmin && user.role !== "admin") {
            return null;
        }

        return <MemoizedComponent {...props} />;
    }

    const wrappedName = WrappedComponent.displayName || WrappedComponent.name || "Component";
    AuthGuardedComponent.displayName = `withAuthGuard(${wrappedName})`;

    return AuthGuardedComponent;
}
