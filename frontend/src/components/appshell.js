"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/authprovider";

const MenuIcon = ({ name, active }) => {
    const cls = `w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
        active ? "scale-105" : ""
    }`;

    switch (name) {
        case "home":
            return (
                <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 10.5L12 3l9 7.5" />
                    <path d="M5 9.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V9.5" />
                </svg>
            );
        case "pool":
            return (
                <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <ellipse cx="12" cy="6" rx="8" ry="3" />
                    <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
                    <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
                </svg>
            );
        case "account":
            return (
                <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 7l9 6 9-6" />
                </svg>
            );
        case "leads":
            return (
                <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="8" r="3.5" />
                    <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
                    <circle cx="17.5" cy="9.5" r="2.5" />
                    <path d="M16 14.8c2.4.4 4.5 2 4.5 5.2" />
                </svg>
            );
        case "campaign":
        default:
            return (
                <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 2L11 13" />
                    <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
            );
    }
};

const MENU_ITEMS = [
    { label: "Home", href: "/", icon: "home", adminOnly: false },
    { label: "Warm-up Pool", href: "/warmuppool", icon: "pool", adminOnly: true },
    { label: "Warm-up Account", href: "/warmupaccount", icon: "account", adminOnly: false },
    { label: "Leads", href: "/leads", icon: "leads", adminOnly: false },
    { label: "Campaign", href: "/campaign", icon: "campaign", adminOnly: false }
];

// Keep pill position across route changes
let persistedPillIndex = 0;

export default function AppShell({ children, requireAdmin = false }) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, loading, socketConnected, sidebarOpen, toggleSidebar, logout } = useAuth();

    useEffect(() => {
        if (!loading && !user) {
            router.replace("/login");
            return;
        }
        if (!loading && user && requireAdmin && user.role !== "admin") {
            router.replace("/");
        }
    }, [loading, user, requireAdmin, router]);

    const visibleMenu = MENU_ITEMS.filter(
        (item) => !item.adminOnly || user?.role === "admin"
    );

    const activeIndex = Math.max(
        0,
        visibleMenu.findIndex(
            (item) =>
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href))
        )
    );

    const [pillIndex, setPillIndex] = useState(persistedPillIndex);

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            setPillIndex(activeIndex);
            persistedPillIndex = activeIndex;
        });
        return () => cancelAnimationFrame(frame);
    }, [activeIndex]);

    if (loading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <p className="text-sm text-slate-500 animate-pulse">Loading...</p>
            </div>
        );
    }

    if (requireAdmin && user.role !== "admin") {
        return null;
    }

    const handleNavClick = () => {
        if (typeof window !== "undefined" && window.innerWidth < 768) {
            toggleSidebar(false);
        }
    };

    const pillOffsetY = pillIndex * 44;

    return (
        <div className="h-screen overflow-hidden flex bg-slate-50 text-slate-800">
            {/* Mobile Backdrop */}
            {sidebarOpen && (
                <div
                    onClick={() => toggleSidebar(false)}
                    className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[2px] md:hidden animate-fade-in"
                />
            )}

            {/* VisionOS Liquid Glass Pill Sidebar — Expands to 240px or collapses to 72px icon rail */}
            <aside
                className={`fixed inset-y-0 left-0 z-40 bg-white/80 backdrop-blur-xl border-r border-slate-200/80 shadow-xs flex flex-col justify-between shrink-0 md:static md:z-auto transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    sidebarOpen
                        ? "w-60 translate-x-0"
                        : "-translate-x-full w-60 md:translate-x-0 md:w-[72px]"
                }`}
            >
                <div>
                    <div className="h-14 px-3.5 border-b border-slate-200/80 flex items-center justify-between">
                        {sidebarOpen ? (
                            <>
                                <span className="text-sm font-semibold text-blue-600 tracking-tight truncate">
                                    Campaign App
                                </span>
                                <button
                                    type="button"
                                    onClick={() => toggleSidebar(false)}
                                    aria-label="Close sidebar"
                                    className="px-2.5 py-1 text-xs border border-slate-200 rounded-full bg-white/70 text-slate-600 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                                >
                                    ✕ Close
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() => toggleSidebar(true)}
                                aria-label="Open sidebar"
                                className="mx-auto p-2 border border-slate-200 rounded-full bg-white hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                            >
                                <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                <span className="block w-4 h-0.5 bg-slate-700" />
                            </button>
                        )}
                    </div>

                    {/* Liquid Glass Navigation Container */}
                    <nav className="p-3">
                        <div className="relative space-y-1">
                            {/* Gliding VisionOS Glass Pill Indicator */}
                            <div
                                aria-hidden="true"
                                style={{ transform: `translateY(${pillOffsetY}px)` }}
                                className="pointer-events-none absolute left-0 right-0 top-0 h-10 rounded-full bg-blue-600/95 shadow-[0_4px_14px_rgba(37,99,235,0.28)] ring-1 ring-blue-500/30 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                            />

                            {visibleMenu.map((item, idx) => {
                                const isActive = idx === activeIndex;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        title={!sidebarOpen ? item.label : undefined}
                                        onClick={handleNavClick}
                                        className={`group relative z-10 h-10 rounded-full flex items-center text-sm font-medium transition-all duration-200 ${
                                            sidebarOpen ? "px-3.5 gap-3" : "justify-center px-0"
                                        } ${
                                            isActive
                                                ? "text-white"
                                                : "text-slate-600 hover:text-blue-600 hover:bg-blue-50/60"
                                        }`}
                                    >
                                        <MenuIcon name={item.icon} active={isActive} />
                                        {sidebarOpen && (
                                            <span className="truncate">{item.label}</span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </nav>
                </div>

                <div className="p-3.5 border-t border-slate-200/80 text-xs text-slate-500 bg-white/50">
                    {sidebarOpen ? (
                        <>
                            <p className="truncate font-medium text-slate-800">{user.name}</p>
                            <p className="capitalize mt-0.5">Role: {user.role}</p>
                        </>
                    ) : (
                        <div
                            title={`${user.name} (${user.role})`}
                            className="w-8 h-8 mx-auto rounded-full bg-blue-50 text-blue-600 font-semibold flex items-center justify-center uppercase"
                        >
                            {user.name?.[0] || "U"}
                        </div>
                    )}
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                {/* Central Top Navbar */}
                <header className="h-14 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        {!sidebarOpen && (
                            <button
                                type="button"
                                onClick={() => toggleSidebar(true)}
                                aria-label="Open sidebar"
                                className="md:hidden p-2 border border-slate-200 rounded-full bg-white hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                            >
                                <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                <span className="block w-4 h-0.5 bg-slate-700" />
                            </button>
                        )}
                        <span className="text-sm font-semibold text-slate-800 truncate">
                            Campaign Salesforce
                        </span>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-600">
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    socketConnected ? "bg-blue-600" : "bg-slate-300"
                                }`}
                            />
                            {socketConnected ? "Live" : "Offline"}
                        </span>
                        <button
                            type="button"
                            onClick={logout}
                            className="px-4 py-1.5 text-xs sm:text-sm font-medium bg-blue-600 text-white rounded-full hover:bg-blue-700 active:scale-95 transition-all cursor-pointer"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {/* Page Content with smooth release transition and hidden scrollbar */}
                <main className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar p-4 sm:p-6">
                    <div key={pathname} className="animate-page-enter">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
