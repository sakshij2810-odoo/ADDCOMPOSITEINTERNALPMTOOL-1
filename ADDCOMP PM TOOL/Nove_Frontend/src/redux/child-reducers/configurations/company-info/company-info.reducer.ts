import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { ILoadState } from "src/redux/store.enums";


import { defaultCompanyInformationState } from "./company-info.state";
import { ICompanyInformation } from "./company-info.types";
import { fetchCompanyInformationAsync } from "./company-info.actions";


const companyInformationSlice = createSlice({
    initialState: defaultCompanyInformationState,
    name: "companyInformation",
    reducers: {
        clearCompanyInformationStateSync: (state) => {
            return defaultCompanyInformationState
        },
    },
    extraReducers: (builder) => {
        // ############################# fetchCompanyInformationAsync ######################################
        builder.addCase(fetchCompanyInformationAsync.pending, (state, action) => {
            state.loading = ILoadState.pending
        })
        builder.addCase(fetchCompanyInformationAsync.fulfilled, (state, action) => {
            state.loading = ILoadState.succeeded
            state.data = action.payload
            state.error = null
        })
        builder.addCase(fetchCompanyInformationAsync.rejected, (state, action) => {
            state.error = action.error.message as string
        })
    },
});

export const companyInformationReducer = companyInformationSlice.reducer;
export const {
    clearCompanyInformationStateSync,
} = companyInformationSlice.actions;
