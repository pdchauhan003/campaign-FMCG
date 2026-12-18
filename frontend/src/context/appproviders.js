"use client";

import { useEffect, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { makeQueryClient } from "@/queries/queryClient";
import { initSentry, Sentry } from "@/lib/sentry";
import { ThemeProvider } from "@/context/themeprovider";
import { ToastProvider } from "@/context/toastprovider";
import { AuthProvider } from "@/context/authprovider";

function ErrorFallback() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-app-canvas p-6">
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3 shadow-xs">
                <h2 className="text-lg font-semibold text-slate-900">Something went wrong</h2>
                <p className="text-sm text-slate-500">
                    An unexpected error occurred. Please reload the page to continue.
                </p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                    Reload Page
                </button>
            </div>
        </div>
    );
}

export function AppProviders({ children }) {
    const [queryClient] = useState(makeQueryClient);

    useEffect(() => {
        initSentry();
    }, []);

    return (
        <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
            <QueryClientProvider client={queryClient}>
                <ThemeProvider>
                    <ToastProvider>
                        <AuthProvider>{children}</AuthProvider>
                    </ToastProvider>
                </ThemeProvider>
            </QueryClientProvider>
        </Sentry.ErrorBoundary>
    );
}
