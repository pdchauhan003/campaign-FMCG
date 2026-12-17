"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import api from "@/api/api";

const AuthContext = createContext(null);

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5002";

export function AuthProvider({ children }) {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [socket, setSocket] = useState(null);
    const [socketConnected, setSocketConnected] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const saved = localStorage.getItem("sidebarOpen");
            if (saved !== null) {
                setSidebarOpen(saved === "true");
            } else if (window.innerWidth < 768) {
                setSidebarOpen(false);
            }
        }
    }, []);

    const toggleSidebar = useCallback((nextOpen) => {
        setSidebarOpen((prev) => {
            const resolved = typeof nextOpen === "boolean" ? nextOpen : !prev;
            if (typeof window !== "undefined") {
                localStorage.setItem("sidebarOpen", String(resolved));
            }
            return resolved;
        });
    }, []);

    const fetchCurrentUser = useCallback(async () => {
        try {
            const res = await api.get("/auth/me");
            setUser(res.data?.data?.user || null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCurrentUser();
    }, [fetchCurrentUser]);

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
    }, [user?._id]);

    const login = async (credentials) => {
        const res = await api.post("/auth/login", credentials);
        const loggedInUser = res.data?.data?.user || null;
        setUser(loggedInUser);
        router.replace("/");
        return res.data;
    };

    const register = async (payload) => {
        const res = await api.post("/auth/register", payload);
        return res.data;
    };

    const verifyOtp = async (payload) => {
        const res = await api.post("/auth/verify-otp", payload);
        router.replace("/login");
        return res.data;
    };

    const resendOtp = async (email) => {
        const res = await api.post("/auth/resend-otp", { email });
        return res.data;
    };

    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } catch {
            // Proceed to clear client state and redirect even if session already expired
        } finally {
            setUser(null);
            if (socket) {
                socket.disconnect();
                setSocket(null);
            }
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
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return context;
}
