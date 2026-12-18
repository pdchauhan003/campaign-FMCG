"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/api/api";
import { queryKeys } from "@/queries/queryKeys";
import { useUiStore } from "@/store/useUiStore";
import { useCampaignDraftStore } from "@/store/useCampaignDraftStore";

const AuthContext = createContext(null);

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5010";

export function AuthProvider({ children }) {
    const router = useRouter();
    const queryClient = useQueryClient();

    const sidebarOpen = useUiStore((state) => state.sidebarOpen);
    const socketConnected = useUiStore((state) => state.socketConnected);
    const hydrateSidebar = useUiStore((state) => state.hydrateSidebar);
    const toggleSidebar = useUiStore((state) => state.toggleSidebar);
    const setSocketConnected = useUiStore((state) => state.setSocketConnected);
    const resetCampaignDraft = useCampaignDraftStore((state) => state.resetCampaignDraft);
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        hydrateSidebar();
    }, [hydrateSidebar]);

    const {
        data: user = null,
        isLoading: loading,
        refetch: fetchCurrentUser
    } = useQuery({
        queryKey: queryKeys.auth.me,
        queryFn: async () => {
            try {
                const res = await api.get("/auth/me");
                return res.data?.data?.user || null;
            } catch {
                return null;
            }
        },
        staleTime: 60 * 1000,
        retry: false
    });

    // Connect Socket.IO when user is authenticated
    useEffect(() => {
        if (!user) {
            if (socket) {
                socket.disconnect();
                setSocket(null);
                setSocketConnected(false);
            }
            return;
        }

        const socketInstance = io(SOCKET_URL, {
            withCredentials: true,
            transports: ["websocket", "polling"]
        });

        socketInstance.on("connect", () => {
            setSocketConnected(true);
        });

        socketInstance.on("disconnect", () => {
            setSocketConnected(false);
        });

        socketInstance.on("connect_error", () => {
            setSocketConnected(false);
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
            setSocketConnected(false);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?._id, setSocketConnected]);

    const loginMutation = useMutation({
        mutationFn: async (credentials) => {
            const res = await api.post("/auth/login", credentials);
            return res.data;
        },
        onSuccess: (data) => {
            const loggedInUser = data?.data?.user || null;
            queryClient.setQueryData(queryKeys.auth.me, loggedInUser);
            router.replace("/");
        }
    });

    const registerMutation = useMutation({
        mutationFn: async (payload) => {
            const res = await api.post("/auth/register", payload);
            return res.data;
        }
    });

    const verifyOtpMutation = useMutation({
        mutationFn: async (payload) => {
            const res = await api.post("/auth/verify-otp", payload);
            return res.data;
        },
        onSuccess: () => {
            router.replace("/login");
        }
    });

    const resendOtpMutation = useMutation({
        mutationFn: async (email) => {
            const res = await api.post("/auth/resend-otp", { email });
            return res.data;
        }
    });

    const login = (credentials) => loginMutation.mutateAsync(credentials);
    const register = (payload) => registerMutation.mutateAsync(payload);
    const verifyOtp = (payload) => verifyOtpMutation.mutateAsync(payload);
    const resendOtp = (email) => resendOtpMutation.mutateAsync(email);

    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } catch {
            // Proceed to clear client state and redirect even if session already expired
        } finally {
            queryClient.clear();
            resetCampaignDraft();
            if (socket) {
                socket.disconnect();
                setSocket(null);
            }
            setSocketConnected(false);
            window.location.replace("/login?logout=1");
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                socket,
                socketConnected,
                sidebarOpen,
                toggleSidebar,
                login,
                register,
                verifyOtp,
                resendOtp,
                logout,
                refreshAuth: fetchCurrentUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return ctx;
}
