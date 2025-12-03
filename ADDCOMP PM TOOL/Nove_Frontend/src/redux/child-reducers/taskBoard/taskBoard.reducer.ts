import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ILoadState } from 'src/redux/store.enums';
import { initialTaskBoardState } from './taskBoard.state';
import { fetchTaskbaordAsync, upsertTaskBoardAsync, editTaskboardAsync } from './taskBoard.actions';
import { ITaskBaord, ITaskBoardItem } from './taskBoard.types';

const taskBoardSlice = createSlice({
  name: 'taskBoard',
  initialState: initialTaskBoardState,
  reducers: {
    // Synchronous actions
    clearTaskBoard: () => {
      return initialTaskBoardState;
    },
    clearTaskBoardData: (state) => {
      state.data = initialTaskBoardState.data;
    },
    fetchTaskboardSuccess: (state, action: PayloadAction<ITaskBaord>) => {
      state.data = action.payload;
      state.loading = ILoadState.succeeded;
    },
  },
  extraReducers: (builder) => {
    // ========== fetchTaskbaordAsync ==========
    builder.addCase(fetchTaskbaordAsync.pending, (state) => {
      state.loading = ILoadState.pending;
      state.data = initialTaskBoardState.data;
    });
    builder.addCase(fetchTaskbaordAsync.fulfilled, (state, action) => {
      state.loading = ILoadState.succeeded;
      state.data = action.payload;
    });
    builder.addCase(fetchTaskbaordAsync.rejected, (state) => {
      state.loading = ILoadState.failed;
    });

    // ========== upsertTaskBoardAsync ==========
    builder.addCase(upsertTaskBoardAsync.fulfilled, (state, action) => {
      const { data, mode, status } = action.payload;
      const statusKey = status || data.status;

      let taskBoardData: ITaskBaord = { ...state.data };

      if (mode === 'new') {
        const checkKeyExist = taskBoardData[statusKey as keyof ITaskBaord];
        if (checkKeyExist && Array.isArray(checkKeyExist)) {
          (taskBoardData as unknown as Record<string, ITaskBoardItem[]>)[statusKey] = [data, ...checkKeyExist];
        } else {
          taskBoardData = {
            ...taskBoardData,
            [statusKey]: [data],
          };
        }
      }

      if (mode === 'delete') {
        const currentStatusData = taskBoardData[statusKey as keyof typeof taskBoardData];
        if (Array.isArray(currentStatusData)) {
          const filteredData = currentStatusData.filter(
            (item) => item.task_uuid !== data.task_uuid
          );
          taskBoardData = {
            ...taskBoardData,
            [statusKey]: filteredData,
          };
        }
      }

      if (mode === 'update') {
        const currentStatusData = taskBoardData[statusKey as keyof typeof taskBoardData];
        if (Array.isArray(currentStatusData)) {
          const updateIndex = currentStatusData.findIndex(
            (item) => item.task_uuid === data.task_uuid
          );
          if (updateIndex > -1) {
            currentStatusData[updateIndex] = data;
          }
        }
      }

      state.loading = ILoadState.succeeded;
      state.data = taskBoardData;
    });

    // ========== editTaskboardAsync ==========
    builder.addCase(editTaskboardAsync.fulfilled, (state, action) => {
      const { data, key } = action.payload;
      const existingTasks = state.data[key as keyof typeof state.data];
      if (existingTasks && Array.isArray(existingTasks)) {
        const tasks = [...existingTasks];
        const index = tasks.findIndex((x) => x.id === data.id);
        if (index > -1) {
          tasks[index] = data;
          state.data = { ...state.data, [key]: tasks };
        }
      }
    });
  },
});

export const taskBoardReducer = taskBoardSlice.reducer;
export const { clearTaskBoard, clearTaskBoardData, fetchTaskboardSuccess } = taskBoardSlice.actions;
