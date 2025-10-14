import { createSlice } from '@reduxjs/toolkit';
import { ILoadState } from 'src/redux/store.enums';
import { initialTaskCalenderState } from './tasksCalender.state';
import { fetchTaskCalenderAsync } from './tasksCalender.actions';

const tasksCalenderSlice = createSlice({
  name: 'tasksCalender',
  initialState: initialTaskCalenderState,
  reducers: {
    // Synchronous actions
    clearTasksCalender: () => {
      return initialTaskCalenderState;
    },
    clearTasksCalenderList: (state) => {
      state.list = initialTaskCalenderState.list;
    },
  },
  extraReducers: (builder) => {
    // ========== fetchTaskCalenderAsync ==========
    builder.addCase(fetchTaskCalenderAsync.pending, (state) => {
      state.loading = ILoadState.pending;
      state.list = [];
    });
    builder.addCase(fetchTaskCalenderAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload;
    });
    builder.addCase(fetchTaskCalenderAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });
  },
});

export const tasksCalenderReducer = tasksCalenderSlice.reducer;
export const { clearTasksCalender, clearTasksCalenderList } = tasksCalenderSlice.actions;
