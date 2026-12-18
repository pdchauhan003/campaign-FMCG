import { configureStore } from "@reduxjs/toolkit";
import uiReducer from "./slices/uiSlice";
import filtersReducer from "./slices/filtersSlice";
import campaignDraftReducer from "./slices/campaignDraftSlice";

export const makeStore = () =>
    configureStore({
        reducer: {
            ui: uiReducer,
            filters: filtersReducer,
            campaignDraft: campaignDraftReducer
        },
        devTools: process.env.NODE_ENV !== "production"
    });
