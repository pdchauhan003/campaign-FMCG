import { create } from "zustand";

const INITIAL_LEADS = {
    search: "",
    industry: "all",
    source: "all",
    status: "all",
    dateRange: "all",
    page: 1,
    limit: 10
};

const INITIAL_CAMPAIGNS = {
    search: "",
    draftOnly: false,
    status: "all",
    category: "all",
    page: 1,
    limit: 12
};

const DEFAULT_ACCOUNTS = {
    search: "",
    category: "all",
    page: 1,
    limit: 10
};

export const useFiltersStore = create((set) => ({
    leads: INITIAL_LEADS,
    campaigns: INITIAL_CAMPAIGNS,
    accounts: {
        "/warmupaccount": { ...DEFAULT_ACCOUNTS },
        "/warmuppool": { ...DEFAULT_ACCOUNTS }
    },

    setLeadsFilter: (patch) =>
        set((state) => ({ leads: { ...state.leads, ...patch } })),
    resetLeadsFilters: () => set({ leads: INITIAL_LEADS }),

    setCampaignsFilter: (patch) =>
        set((state) => ({ campaigns: { ...state.campaigns, ...patch } })),
    resetCampaignsFilters: () => set({ campaigns: INITIAL_CAMPAIGNS }),

    setAccountsFilter: ({ apiBase, ...patch }) =>
        set((state) => ({
            accounts: {
                ...state.accounts,
                [apiBase]: {
                    ...(state.accounts[apiBase] || DEFAULT_ACCOUNTS),
                    ...patch
                }
            }
        })),
    resetAccountsFilters: (apiBase) =>
        set((state) => ({
            accounts: {
                ...state.accounts,
                [apiBase]: { ...DEFAULT_ACCOUNTS }
            }
        }))
}));
