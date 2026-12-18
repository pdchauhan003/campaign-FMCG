import * as Sentry from "@sentry/react";

let initialized = false;

export function initSentry() {
    if (initialized || typeof window === "undefined") return;
    const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
    if (!dsn) return;

    Sentry.init({
        dsn,
        integrations: [Sentry.browserTracingIntegration()],
        tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 1.0,
        environment: process.env.NODE_ENV || "development"
    });
    initialized = true;
}

export function captureAppError(error, context = {}) {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    if (!initialized) initSentry();
    Sentry.captureException(error, { extra: context });
}

export { Sentry };
