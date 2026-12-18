import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    sidebarOpen: true,
    sidebarHydrated: false,
    socketConnected: false,
    activePillIndex: 0,
    dashboardRange: "monthly",
    dashboardChartTab: "emails"
};

const uiSlice = createSlice({
    name: "ui",
    initialState,
    reducers: {
        hydrateSidebar(state) {
            if (state.sidebarHydrated || typeof window === "undefined") return;
            const saved = localStorage.getItem("sidebarOpen");
            if (saved !== null) {
                state.sidebarOpen = saved === "true";
            } else if (window.innerWidth < 768) {
                state.sidebarOpen = false;
            }
            state.sidebarHydrated = true;
        },
        toggleSidebar(state, action) {
            const next = typeof action.payload === "boolean" ? action.payload : !state.sidebarOpen;
            state.sidebarOpen = next;
            if (typeof window !== "undefined") {
                localStorage.setItem("sidebarOpen", String(next));
            }
        },
        setSocketConnected(state, action) {
            state.socketConnected = Boolean(action.payload);
        },
        setActivePillIndex(state, action) {
            state.activePillIndex = action.payload;
        },
        setDashboardRange(state, action) {
            state.dashboardRange = action.payload;
        },
        setDashboardChartTab(state, action) {
            state.dashboardChartTab = action.payload;
        }
    }
});

export const {
    hydrateSidebar,
    toggleSidebar,
    setSocketConnected,
    setActivePillIndex,
    setDashboardRange,
    setDashboardChartTab
} = uiSlice.actions;

export default uiSlice.reducer;
