import { create } from "zustand";

export const useUiStore = create((set, get) => ({
    sidebarOpen: true,
    sidebarHydrated: false,
    socketConnected: false,
    activePillIndex: 0,
    dashboardRange: "monthly",
    dashboardChartTab: "emails",

    hydrateSidebar: () => {
        if (get().sidebarHydrated || typeof window === "undefined") return;
        const saved = localStorage.getItem("sidebarOpen");
        let nextOpen = true;
        if (saved !== null) {
            nextOpen = saved === "true";
        } else if (window.innerWidth < 768) {
            nextOpen = false;
        }
        set({ sidebarOpen: nextOpen, sidebarHydrated: true });
    },

    toggleSidebar: (nextOpen) => {
        const resolved = typeof nextOpen === "boolean" ? nextOpen : !get().sidebarOpen;
        if (typeof window !== "undefined") {
            localStorage.setItem("sidebarOpen", String(resolved));
        }
        set({ sidebarOpen: resolved });
    },

    setSocketConnected: (connected) => set({ socketConnected: Boolean(connected) }),
    setActivePillIndex: (index) => set({ activePillIndex: index }),
    setDashboardRange: (range) => set({ dashboardRange: range }),
    setDashboardChartTab: (tab) => set({ dashboardChartTab: tab })
}));
