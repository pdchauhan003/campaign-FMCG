import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    leads: {
        search: "",
        industry: "all",
        source: "all",
        status: "all",
        dateRange: "all",
        page: 1,
        limit: 10
    },
    campaigns: {
        search: "",
        draftOnly: false,
        status: "all",
        category: "all",
        page: 1,
        limit: 12
    },
    accounts: {
        "/warmupaccount": { search: "", category: "all", page: 1, limit: 10 },
        "/warmuppool": { search: "", category: "all", page: 1, limit: 10 }
    }
};

const filtersSlice = createSlice({
    name: "filters",
    initialState,
    reducers: {
        setLeadsFilter(state, action) {
            state.leads = { ...state.leads, ...action.payload };
        },
        resetLeadsFilters(state) {
            state.leads = initialState.leads;
        },
        setCampaignsFilter(state, action) {
            state.campaigns = { ...state.campaigns, ...action.payload };
        },
        resetCampaignsFilters(state) {
            state.campaigns = initialState.campaigns;
        },
        setAccountsFilter(state, action) {
            const { apiBase, ...patch } = action.payload;
            const current = state.accounts[apiBase] || { search: "", category: "all", page: 1, limit: 10 };
            state.accounts[apiBase] = { ...current, ...patch };
        },
        resetAccountsFilters(state, action) {
            const apiBase = action.payload;
            state.accounts[apiBase] = { search: "", category: "all", page: 1, limit: 10 };
        }
    }
});

export const {
    setLeadsFilter,
    resetLeadsFilters,
    setCampaignsFilter,
    resetCampaignsFilters,
    setAccountsFilter,
    resetAccountsFilters
} = filtersSlice.actions;

export default filtersSlice.reducer;
