import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    campaignId: null,
    selectedLeadIds: [],
    selectedAccountIds: []
};

const campaignDraftSlice = createSlice({
    name: "campaignDraft",
    initialState,
    reducers: {
        syncDraftFromCampaign(state, action) {
            const campaign = action.payload;
            if (!campaign?._id) return;
            state.campaignId = campaign._id;
            if (Array.isArray(campaign.leadIds)) {
                state.selectedLeadIds = campaign.leadIds.map((l) => (typeof l === "string" ? l : l._id));
            }
            if (Array.isArray(campaign.accountIds)) {
                state.selectedAccountIds = campaign.accountIds.map((a) => (typeof a === "string" ? a : a._id));
            }
        },
        setSelectedLeadIds(state, action) {
            state.selectedLeadIds = action.payload;
        },
        toggleDraftLeadId(state, action) {
            const id = action.payload;
            if (state.selectedLeadIds.includes(id)) {
                state.selectedLeadIds = state.selectedLeadIds.filter((x) => x !== id);
            } else {
                state.selectedLeadIds.push(id);
            }
        },
        addDraftLeadIds(state, action) {
            const merged = new Set([...state.selectedLeadIds, ...action.payload]);
            state.selectedLeadIds = Array.from(merged);
        },
        setSelectedAccountIds(state, action) {
            state.selectedAccountIds = action.payload;
        },
        toggleDraftAccountId(state, action) {
            const id = action.payload;
            if (state.selectedAccountIds.includes(id)) {
                state.selectedAccountIds = state.selectedAccountIds.filter((x) => x !== id);
            } else {
                state.selectedAccountIds.push(id);
            }
        },
        resetCampaignDraft() {
            return initialState;
        }
    }
});

export const {
    syncDraftFromCampaign,
    setSelectedLeadIds,
    toggleDraftLeadId,
    addDraftLeadIds,
    setSelectedAccountIds,
    toggleDraftAccountId,
    resetCampaignDraft
} = campaignDraftSlice.actions;

export default campaignDraftSlice.reducer;
