"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/authprovider";
import { useTheme } from "@/context/themeprovider";
import { useUiStore } from "@/store/useUiStore";
import { AppShellSkeleton } from "@/components/common/skeletons";
import Tooltip from "@/components/common/tooltip";
import NavbarSearch from "@/components/common/navbarsearch";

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

export default function AppShell({ children, requireAdmin = false }) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, loading, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const sidebarOpen = useUiStore((state) => state.sidebarOpen);
    const socketConnected = useUiStore((state) => state.socketConnected);
    const persistedPillIndex = useUiStore((state) => state.activePillIndex);
    const setActivePillIndex = useUiStore((state) => state.setActivePillIndex);
    const toggleSidebar = useUiStore((state) => state.toggleSidebar);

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
    const [isClosing, setIsClosing] = useState(false);
    const navTimerRef = useRef(null);

    useEffect(() => {
        setIsClosing(false);
        const frame = requestAnimationFrame(() => {
            setPillIndex(activeIndex);
            setActivePillIndex(activeIndex);
        });
        return () => cancelAnimationFrame(frame);
    }, [activeIndex, pathname, setActivePillIndex]);

    useEffect(() => {
        return () => {
            if (navTimerRef.current) clearTimeout(navTimerRef.current);
        };
    }, []);

    if (loading || !user) {
        return <AppShellSkeleton />;
    }

    if (requireAdmin && user.role !== "admin") {
        return null;
    }

    const handleNavClick = (event, href) => {
        if (typeof window !== "undefined" && window.innerWidth < 768) {
            toggleSidebar(false);
        }
        if (href === pathname) return;
        event.preventDefault();
        if (navTimerRef.current) clearTimeout(navTimerRef.current);
        setIsClosing(true);
        navTimerRef.current = setTimeout(() => {
            router.push(href);
        }, 220);
    };

    const pillOffsetY = pillIndex * 44;

    return (
        <div className="h-screen overflow-hidden flex bg-[#e8eaef] bg-app-canvas text-slate-800">
            {/* Mobile Backdrop */}
            {sidebarOpen && (
                <div
                    onClick={() => toggleSidebar(false)}
                    className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[2px] md:hidden animate-fade-in"
                />
            )}

            {/* VisionOS Liquid Glass Pill Sidebar — Light surface in Light Mode, Charcoal in Dark Mode */}
            <aside
                className={`fixed inset-y-0 left-0 z-40 bg-white text-slate-900 backdrop-blur-xl border-r border-slate-200 shadow-sm flex flex-col justify-between shrink-0 md:static md:z-auto transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    sidebarOpen
                        ? "w-60 translate-x-0"
                        : "-translate-x-full w-60 md:translate-x-0 md:w-[72px]"
                }`}
            >
                <div>
                    <div className="h-14 px-3.5 border-b border-slate-200 flex items-center justify-between">
                        {sidebarOpen ? (
                            <>
                                <span className="text-sm font-semibold text-slate-900 tracking-tight truncate">
                                    Campaign App
                                </span>
                                <Tooltip content="Collapse sidebar" side="bottom">
                                    <button
                                        type="button"
                                        onClick={() => toggleSidebar(false)}
                                        aria-label="Close sidebar"
                                        className="p-1.5 border border-slate-200 rounded-full bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                                    >
                                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M18 6L6 18" />
                                            <path d="M6 6l12 12" />
                                        </svg>
                                    </button>
                                </Tooltip>
                            </>
                        ) : (
                            <Tooltip content="Expand sidebar" side="right" className="mx-auto inline-flex">
                                <button
                                    type="button"
                                    onClick={() => toggleSidebar(true)}
                                    aria-label="Open sidebar"
                                    className="p-2 border border-slate-200 rounded-full bg-slate-50 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                                >
                                    <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                    <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                    <span className="block w-4 h-0.5 bg-slate-700" />
                                </button>
                            </Tooltip>
                        )}
                    </div>

                    {/* Liquid Glass Navigation Container */}
                    <nav className="p-3">
                        <div className="relative space-y-1">
                            {/* Gliding VisionOS Pill Indicator */}
                            <div
                                aria-hidden="true"
                                style={{
                                    transform: sidebarOpen
                                        ? `translateY(${pillOffsetY}px)`
                                        : `translate(-50%, ${pillOffsetY}px)`,
                                }}
                                className={`pointer-events-none absolute top-0.5 h-9 rounded-full bg-[#2C2C2E] dark:bg-[#F1F3FA] shadow-[0_4px_12px_rgba(5,5,5,0.18)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    sidebarOpen ? "left-1 right-1" : "left-1/2 w-9"
                                }`}
                            />

                            {visibleMenu.map((item, idx) => {
                                const isActive = idx === activeIndex;
                                return (
                                    <Tooltip
                                        key={item.href}
                                        content={item.label}
                                        side="right"
                                        disabled={sidebarOpen}
                                        className="block w-full"
                                    >
                                        <Link
                                            href={item.href}
                                            onClick={(e) => handleNavClick(e, item.href)}
                                            className={`group relative z-10 h-10 w-full rounded-full flex items-center text-sm font-medium transition-all duration-200 ${
                                                sidebarOpen ? "px-3.5 gap-3" : "justify-center px-0"
                                            } ${
                                                isActive
                                                    ? "text-[#F1F3FA] dark:text-[#050505] font-semibold"
                                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                                            }`}
                                        >
                                            <MenuIcon name={item.icon} active={isActive} />
                                            {sidebarOpen && (
                                                <span className="truncate">{item.label}</span>
                                            )}
                                        </Link>
                                    </Tooltip>
                                );
                            })}
                        </div>
                    </nav>
                </div>

                <div className="p-3.5 border-t border-slate-200 text-xs text-slate-600 bg-slate-50/70">
                    {sidebarOpen ? (
                        <>
                            <p className="truncate font-medium text-slate-900">{user.name}</p>
                            <p className="capitalize mt-0.5">Role: {user.role}</p>
                        </>
                    ) : (
                        <Tooltip
                            content={`${user.name} (${user.role})`}
                            side="right"
                            className="flex justify-center"
                        >
                            <div className="w-8 h-8 rounded-full bg-[#2C2C2E] text-[#F1F3FA] dark:bg-[#F1F3FA] dark:text-[#050505] font-semibold flex items-center justify-center uppercase">
                                {user.name?.[0] || "U"}
                            </div>
                        </Tooltip>
                    )}
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                {/* Central Top Navbar — Light surface in Light Mode, Charcoal in Dark Mode */}
                <header className="h-14 bg-white text-slate-900 border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        {!sidebarOpen && (
                            <button
                                type="button"
                                onClick={() => toggleSidebar(true)}
                                aria-label="Open sidebar"
                                className="md:hidden p-2 border border-slate-200 rounded-full bg-slate-50 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                            >
                                <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                <span className="block w-4 h-0.5 bg-slate-700 mb-1" />
                                <span className="block w-4 h-0.5 bg-slate-700" />
                            </button>
                        )}
                        <span className="text-sm font-semibold text-slate-900 truncate hidden sm:inline">
                            Campaign Salesforce
                        </span>
                    </div>

                    <NavbarSearch isAdmin={user?.role === "admin"} />

                    <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
                        <Tooltip
                            content={socketConnected ? "Real-time updates connected" : "Real-time updates offline"}
                            side="bottom"
                            className="hidden sm:inline-flex"
                        >
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-default">
                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        socketConnected ? "bg-[#C4BC38]" : "bg-slate-300"
                                    }`}
                                />
                                {socketConnected ? "Live" : "Offline"}
                            </span>
                        </Tooltip>
                        <Tooltip
                            content={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            side="bottom"
                        >
                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label="Toggle dark or light mode"
                                className="p-2 rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                            >
                            {theme === "dark" ? (
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="4" />
                                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                                </svg>
                            ) : (
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                                </svg>
                            )}
                            </button>
                        </Tooltip>
                        <button
                            type="button"
                            onClick={logout}
                            className="px-4 py-1.5 text-xs sm:text-sm font-medium bg-[#2C2C2E] text-[#F1F3FA] border border-[#2C2C2E] rounded-full hover:bg-[#050505] active:scale-95 transition-all cursor-pointer"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {/* Page Content with rounded close/open transition and hidden scrollbar */}
                <main className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar p-4 sm:p-6">
                    <div
                        key={pathname}
                        className={isClosing ? "animate-page-exit" : "animate-page-enter"}
                    >
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
