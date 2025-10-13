import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ILoadState } from 'src/redux/store.enums';
import { initialTaskListState } from './taskList.state';
import {
  fetchTaskListAsync,
  fetchTaskListNewAsync,
  fetchSubTaskListAsync,
  fetchSingleTaskListAsync,
  fetchProjectTaskListAsync,
  upsertTaskListItemAsync,
  upsertSubTaskListItemAsync,
  deleteSubTaskListItemAsync,
  fetchtasklistdetailAsync,
  upsertTaskWithAiAsync,
} from './taskList.actions';

const taskListSlice = createSlice({
  name: 'taskList',
  initialState: initialTaskListState,
  reducers: {
    // Synchronous actions
    clearTaskListItem: (state) => {
      state.loading = ILoadState.pending;
      state.list = initialTaskListState.list;
    },
    clearSubTaskListItem: (state) => {
      state.subTaskListLoading = ILoadState.pending;
      state.subTaskList = initialTaskListState.subTaskList;
    },
    clearTaskListState: () => {
      return initialTaskListState;
    },
    clearSingleTaskListItem: (state) => {
      state.TaskListLoading = ILoadState.pending;
      state.TaskListItem = initialTaskListState.TaskListItem;
    },
  },
  extraReducers: (builder) => {
    // ========== fetchTaskListAsync ==========
    builder.addCase(fetchTaskListAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchTaskListAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.data;
      state.totalRecords = action.payload.totalRecords;
    });
    builder.addCase(fetchTaskListAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });

    // ========== fetchTaskListNewAsync ==========
    builder.addCase(fetchTaskListNewAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchTaskListNewAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.data;
      state.totalRecords = action.payload.totalRecords;
    });
    builder.addCase(fetchTaskListNewAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });

    // ========== fetchSubTaskListAsync ==========
    builder.addCase(fetchSubTaskListAsync.pending, (state) => {
      state.subTaskListLoading = ILoadState.pending;
    });
    builder.addCase(fetchSubTaskListAsync.fulfilled, (state, action) => {
      state.subTaskListLoading = ILoadState.succeeded;
      state.subTaskList = action.payload.data;
      state.subTaskListTotalRecords = action.payload.totalRecords;
    });
    builder.addCase(fetchSubTaskListAsync.rejected, (state) => {
      state.subTaskListLoading = ILoadState.failed;
    });

    // ========== fetchSingleTaskListAsync ==========
    builder.addCase(fetchSingleTaskListAsync.pending, (state) => {
      state.TaskListLoading = ILoadState.pending;
    });
    builder.addCase(fetchSingleTaskListAsync.fulfilled, (state, action) => {
      state.TaskListLoading = ILoadState.succeeded;
      state.TaskListItem = action.payload;
    });
    builder.addCase(fetchSingleTaskListAsync.rejected, (state) => {
      state.TaskListLoading = ILoadState.failed;
    });

    // ========== fetchProjectTaskListAsync ==========
    builder.addCase(fetchProjectTaskListAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchProjectTaskListAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.data;
      state.totalRecords = action.payload.totalRecords;
    });
    builder.addCase(fetchProjectTaskListAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });

    // ========== upsertTaskListItemAsync ==========
    builder.addCase(upsertTaskListItemAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(upsertTaskListItemAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      // Update or add the task in the list
      const taskIndex = state.list.findIndex((task) => task.task_uuid === action.payload.task_uuid);
      if (taskIndex >= 0) {
        state.list[taskIndex] = action.payload;
      } else {
        state.list.push(action.payload);
      }
    });
    builder.addCase(upsertTaskListItemAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });

    // ========== upsertSubTaskListItemAsync ==========
    builder.addCase(upsertSubTaskListItemAsync.pending, (state) => {
      state.subTaskListLoading = ILoadState.pending;
    });
    builder.addCase(upsertSubTaskListItemAsync.fulfilled, (state, action) => {
      state.subTaskListLoading = ILoadState.succeeded;
      // Update or add the subtask in the list
      const subtaskIndex = state.subTaskList.findIndex((task) => task.task_uuid === action.payload.task_uuid);
      if (subtaskIndex >= 0) {
        state.subTaskList[subtaskIndex] = action.payload;
      } else {
        state.subTaskList.push(action.payload);
      }
    });
    builder.addCase(upsertSubTaskListItemAsync.rejected, (state) => {
      state.subTaskListLoading = ILoadState.failed;
    });

    // ========== deleteSubTaskListItemAsync ==========
    builder.addCase(deleteSubTaskListItemAsync.pending, (state) => {
      state.subTaskListLoading = ILoadState.pending;
    });
    builder.addCase(deleteSubTaskListItemAsync.fulfilled, (state, action) => {
      state.subTaskListLoading = ILoadState.succeeded;
      // Remove the deleted subtask from the list
      state.subTaskList = state.subTaskList.filter((task) => task.task_uuid !== action.payload);
    });
    builder.addCase(deleteSubTaskListItemAsync.rejected, (state) => {
      state.subTaskListLoading = ILoadState.failed;
    });

    // ========== fetchtasklistdetailAsync ==========
    builder.addCase(fetchtasklistdetailAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(fetchtasklistdetailAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.list = action.payload.data;
      state.totalRecords = action.payload.totalRecords;
    });
    builder.addCase(fetchtasklistdetailAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });

    // ========== upsertTaskWithAiAsync ==========
    builder.addCase(upsertTaskWithAiAsync.pending, (state) => {
      state.loading = ILoadState.pending;
    });
    builder.addCase(upsertTaskWithAiAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      // Update or add the task in the list
      const taskIndex = state.list.findIndex((task) => task.task_uuid === action.payload.task_uuid);
      if (taskIndex >= 0) {
        state.list[taskIndex] = action.payload;
      } else {
        state.list.push(action.payload);
      }
    });
    builder.addCase(upsertTaskWithAiAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });
  },
});

export const taskListReducer = taskListSlice.reducer;
export const {
  clearTaskListItem,
  clearSubTaskListItem,
  clearTaskListState,
  clearSingleTaskListItem,
} = taskListSlice.actions;
