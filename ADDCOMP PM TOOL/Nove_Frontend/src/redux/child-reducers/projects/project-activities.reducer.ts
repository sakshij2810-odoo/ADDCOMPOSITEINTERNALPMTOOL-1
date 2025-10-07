import { createSlice } from '@reduxjs/toolkit';

import { ILoadState } from 'src/redux/store.enums';
import { initialProjectState } from './projects.state';
import {
  fetchMultipleProjectActivitiesAsync,
  fetchMultipleProjectActivitiesWithArgsAsync,
  fetchSingleProjectActivityWithArgsAsync,
  upsertSingleProjectActivityWithCallbackAsync,
} from './project-activities.actions';

const projectActivitiesSlice = createSlice({
  initialState: initialProjectState,
  name: 'project-activities',
  reducers: {
    clearProjectActivitiesFullStateSync: (state) => {
      return initialProjectState;
    },
    clearSingleProjectSync: (state) => {
      state.projectLoading = initialProjectState.projectLoading;
      state.project = initialProjectState.project;
      state.error = initialProjectState.error;
    },
  },
  extraReducers: (builder) => {
    // ############################# fetchMultipleProjectActivitiesAsync ######################################
    builder.addCase(fetchMultipleProjectActivitiesAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchMultipleProjectActivitiesAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.data;
      state.totalRecords = action.payload.count;
      state.error = null;
    });
    builder.addCase(fetchMultipleProjectActivitiesAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.error.message as string;
    });

    // ############################# fetchMultipleProjectActivitiesWithArgsAsync ######################################
    builder.addCase(fetchMultipleProjectActivitiesWithArgsAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchMultipleProjectActivitiesWithArgsAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.data;
      state.totalRecords = action.payload.count;
      state.error = null;
    });
    builder.addCase(fetchMultipleProjectActivitiesWithArgsAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.error.message as string;
    });

    // #################################### fetchSingleProjectActivityWithArgsAsync ##############################################
    builder.addCase(fetchSingleProjectActivityWithArgsAsync.pending, (state) => {
      state.projectLoading = ILoadState.pending;
    });
    builder.addCase(fetchSingleProjectActivityWithArgsAsync.fulfilled, (state, action) => {
      state.projectLoading = ILoadState.succeeded;
      state.project = action.payload;
      state.error = null;
    });
    builder.addCase(fetchSingleProjectActivityWithArgsAsync.rejected, (state, action) => {
      state.projectLoading = ILoadState.failed;
      state.error = action.error.message as string;
    });

    // #################################### upsertSingleProjectActivityWithCallbackAsync ##############################################
    builder.addCase(upsertSingleProjectActivityWithCallbackAsync.pending, (state) => {
      state.projectLoading = ILoadState.pending;
    });
    builder.addCase(upsertSingleProjectActivityWithCallbackAsync.fulfilled, (state, action) => {
      state.projectLoading = ILoadState.succeeded;
      state.project = action.payload;
      state.error = null;
    });
    builder.addCase(upsertSingleProjectActivityWithCallbackAsync.rejected, (state, action) => {
      state.projectLoading = ILoadState.failed;
      state.error = action.error.message as string;
    });
  },
});

export const projectActivitiesReducer = projectActivitiesSlice.reducer;
export const { clearProjectActivitiesFullStateSync, clearSingleProjectSync } =
  projectActivitiesSlice.actions;
