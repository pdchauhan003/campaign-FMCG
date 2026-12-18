import { create } from "zustand";

const INITIAL_STATE = {
    campaignId: null,
    selectedLeadIds: [],
    selectedAccountIds: []
};

export const useCampaignDraftStore = create((set) => ({
    ...INITIAL_STATE,

    syncDraftFromCampaign: (campaign) => {
        if (!campaign?._id) return;
        set((state) => ({
            campaignId: campaign._id,
            selectedLeadIds: Array.isArray(campaign.leadIds)
                ? campaign.leadIds.map((l) => (typeof l === "string" ? l : l._id))
                : state.selectedLeadIds,
            selectedAccountIds: Array.isArray(campaign.accountIds)
                ? campaign.accountIds.map((a) => (typeof a === "string" ? a : a._id))
                : state.selectedAccountIds
        }));
    },

    setSelectedLeadIds: (ids) => set({ selectedLeadIds: ids }),

    toggleDraftLeadId: (id) =>
        set((state) => ({
            selectedLeadIds: state.selectedLeadIds.includes(id)
                ? state.selectedLeadIds.filter((x) => x !== id)
                : [...state.selectedLeadIds, id]
        })),

    addDraftLeadIds: (ids) =>
        set((state) => ({
            selectedLeadIds: Array.from(new Set([...state.selectedLeadIds, ...ids]))
        })),

    setSelectedAccountIds: (ids) => set({ selectedAccountIds: ids }),

    toggleDraftAccountId: (id) =>
        set((state) => ({
            selectedAccountIds: state.selectedAccountIds.includes(id)
                ? state.selectedAccountIds.filter((x) => x !== id)
                : [...state.selectedAccountIds, id]
        })),

    resetCampaignDraft: () => set(INITIAL_STATE)
}));
