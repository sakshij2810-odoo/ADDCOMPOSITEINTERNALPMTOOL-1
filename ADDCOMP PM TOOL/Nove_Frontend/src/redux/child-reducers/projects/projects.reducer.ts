import { createSlice } from '@reduxjs/toolkit';
import { ILoadState } from 'src/redux/store.enums';
import { initialProjectState } from './projects.state';
import {
  fetchProjectsAsync,
  fetchSingleProjectAsync,
  createProjectAsync,
  updateProjectAsync,
  deleteProjectAsync,
} from './projects.actions';

const projectsSlice = createSlice({
  name: 'projects',
  initialState: initialProjectState,
  reducers: {
    // Synchronous actions
    clearProjectsError: (state) => {
      state.error = null;
    },
    clearSingleProject: (state) => {
      state.project = null;
      state.projectLoading = ILoadState.pending;
    },
    clearProjectsList: (state) => {
      state.list = [];
      state.totalRecords = 0;
      state.loading = ILoadState.pending;
    },
  },
  extraReducers: (builder) => {
    // ========== fetchProjectsAsync ==========
    builder.addCase(fetchProjectsAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchProjectsAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.list;
      state.totalRecords = action.payload.totalRecords;
      state.error = null;
    });
    builder.addCase(fetchProjectsAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });

    // ========== fetchSingleProjectAsync ==========
    builder.addCase(fetchSingleProjectAsync.pending, (state) => {
      state.projectLoading = ILoadState.pending;
    });
    builder.addCase(fetchSingleProjectAsync.fulfilled, (state, action) => {
      state.projectLoading = ILoadState.succeeded;
      state.project = action.payload;
      state.error = null;
    });
    builder.addCase(fetchSingleProjectAsync.rejected, (state, action) => {
      state.projectLoading = ILoadState.failed;
      state.error = action.payload as string;
    });

    // ========== createProjectAsync ==========
    builder.addCase(createProjectAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(createProjectAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.error = null;
      // The list will be refreshed by the auto-dispatched fetchProjectsAsync
    });
    builder.addCase(createProjectAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });

    // ========== updateProjectAsync ==========
    builder.addCase(updateProjectAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(updateProjectAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.error = null;
      // The list will be refreshed by the auto-dispatched fetchProjectsAsync
    });
    builder.addCase(updateProjectAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });

    // ========== deleteProjectAsync ==========
    builder.addCase(deleteProjectAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(deleteProjectAsync.fulfilled, (state) => {
      state.loading = ILoadState.succeeded;
      state.error = null;
      // The list will be refreshed by the auto-dispatched fetchProjectsAsync
    });
    builder.addCase(deleteProjectAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });
  },
});

export const projectsReducer = projectsSlice.reducer;
export const { clearProjectsError, clearSingleProject, clearProjectsList } = projectsSlice.actions;
