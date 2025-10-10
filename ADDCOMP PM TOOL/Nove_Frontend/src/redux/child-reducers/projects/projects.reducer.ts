import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IProjectState } from './projects.types';
import { initialProjectState } from './projects.state';
import { ILoadState } from 'src/redux/store.enums';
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
    setProjectsLoading: (state, action: PayloadAction<ILoadState>) => {
      state.loading = action.payload;
    },
    setProjectLoading: (state, action: PayloadAction<ILoadState>) => {
      state.projectLoading = action.payload;
    },
    setProjectsError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = ILoadState.failed;
    },
    clearProjectsError: (state) => {
      state.error = null;
    },
    clearProjectsList: (state) => {
      state.list = initialProjectState.list;
      state.totalRecords = initialProjectState.totalRecords;
    },
    clearSingleProject: (state) => {
      state.project = initialProjectState.project;
      state.projectLoading = ILoadState.pending;
    },
    clearProjectsState: () => {
      return initialProjectState;
    },
  },
  extraReducers: (builder) => {
    // ========== fetchProjectsAsync ==========
    builder.addCase(fetchProjectsAsync.pending, (state) => {
      state.loading = ILoadState.pending;
      state.error = null;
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
      state.error = null;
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
      state.error = null;
    });
    builder.addCase(createProjectAsync.fulfilled, (state) => {
      state.loading = ILoadState.succeeded;
      state.error = null;
      // Note: The projects list is refreshed via fetchProjectsAsync in the thunk
    });
    builder.addCase(createProjectAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });

    // ========== updateProjectAsync ==========
    builder.addCase(updateProjectAsync.pending, (state) => {
      state.loading = ILoadState.pending;
      state.error = null;
    });
    builder.addCase(updateProjectAsync.fulfilled, (state) => {
      state.loading = ILoadState.succeeded;
      state.error = null;
      // Note: The projects list is refreshed via fetchProjectsAsync in the thunk
    });
    builder.addCase(updateProjectAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });

    // ========== deleteProjectAsync ==========
    builder.addCase(deleteProjectAsync.pending, (state) => {
      state.loading = ILoadState.pending;
      state.error = null;
    });
    builder.addCase(deleteProjectAsync.fulfilled, (state) => {
      state.loading = ILoadState.succeeded;
      state.error = null;
      // Note: The projects list is refreshed via fetchProjectsAsync in the thunk
    });
    builder.addCase(deleteProjectAsync.rejected, (state, action) => {
      state.loading = ILoadState.failed;
      state.error = action.payload as string;
    });
  },
});

export const projectsReducer = projectsSlice.reducer;
export const {
  setProjectsLoading,
  setProjectLoading,
  setProjectsError,
  clearProjectsError,
  clearProjectsList,
  clearSingleProject,
  clearProjectsState,
} = projectsSlice.actions;
