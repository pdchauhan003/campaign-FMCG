import axios from "axios";
import { captureAppError } from "@/lib/sentry";

const BASE_URL =
    typeof window !== "undefined"
        ? "/api"
        : process.env.NEXT_PUBLIC_API_URL || "http://localhost:5010/api";

const api = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
    timeout: 8000,
    headers: {
        "Content-Type": "application/json"
    }
});

const getCookie = (name) => {
    if (typeof document === "undefined") return null;
    const match = document.cookie
        .split("; ")
        .find((row) => row.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.split("=")[1]) : null;
};

api.interceptors.request.use((config) => {
    const method = (config.method || "get").toLowerCase();
    if (["post", "put", "patch", "delete"].includes(method)) {
        const csrfToken = getCookie("csrfToken");
        if (csrfToken) {
            config.headers["X-CSRF-Token"] = csrfToken;
        }
    }
    return config;
});

let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error) => {
    pendingQueue.forEach((promise) => {
        if (error) {
            promise.reject(error);
        } else {
            promise.resolve();
        }
    });
    pendingQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const url = originalRequest?.url || "";

        const skipRefreshPaths = [
            "/auth/login",
            "/auth/register",
            "/auth/refresh",
            "/auth/verify-otp",
            "/auth/resend-otp",
            "/auth/forgot-password",
            "/auth/reset-password"
        ];

        const shouldSkip = skipRefreshPaths.some((path) => url.includes(path));

        if (status === 401 && !originalRequest?._retry && !shouldSkip) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    pendingQueue.push({ resolve, reject });
                }).then(() => api(originalRequest));
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                await api.post("/auth/refresh");
                processQueue(null);
                return api(originalRequest);
            } catch (refreshError) {
                processQueue(refreshError);
                return Promise.reject(refreshError);
            } finally {
                isRefreshing = false;
            }
        }

        if (!status || status >= 500) {
            if (error.name !== "CanceledError" && error.code !== "ERR_CANCELED") {
                captureAppError(error, { url, status });
            }
        }

        return Promise.reject(error);
    }
);

export default api;
