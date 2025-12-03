import { produce } from "immer";
import { ILoadState as LoadState } from "src/redux/store.enums";
import { CLEAR_SCHEDULE_TASK_STATE, FETCH_SCHEDULE_TASK_FAILED, FETCH_SCHEDULE_TASK_LIST_FAILED, FETCH_SCHEDULE_TASK_LIST_PROGRESS, FETCH_SCHEDULE_TASK_LIST_SUCCESS, FETCH_SCHEDULE_TASK_PROGRESS, FETCH_SCHEDULE_TASK_SUCCESS } from "./scheduleTaskActions";
import { CLEAR_SCHEDULE_TASK } from "./scheduleTaskActions";
import { initialScheduleTaskState } from "./defaultState";
import { IScheduleTaskState } from "./scheduleTask.types";

export const scheduleTaskReducer = (
  state: IScheduleTaskState = initialScheduleTaskState,
  action: { type: string; payload?: any },
): IScheduleTaskState => {
  switch (action.type) {
    case FETCH_SCHEDULE_TASK_LIST_PROGRESS: {
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.loading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_SCHEDULE_TASK_LIST_SUCCESS: {
      const { data, totalRecords } = action.payload;
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.loading = LoadState.succeeded;
        draftState.list = data;
        draftState.totalRecords = totalRecords;
      });
      return newState;
    }
    case FETCH_SCHEDULE_TASK_LIST_FAILED: {
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.loading = LoadState.failed;
      });
      return newState;
    }

    case FETCH_SCHEDULE_TASK_PROGRESS: {
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.scheduleTaskLoading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_SCHEDULE_TASK_SUCCESS: {
      const { data } = action.payload;
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.scheduleTaskLoading = LoadState.succeeded;
        draftState.scheduleTask = data;
      });
      return newState;
    }
    case FETCH_SCHEDULE_TASK_FAILED: {
      const { errorMessage } = action.payload;
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.scheduleTaskLoading = LoadState.failed;
        draftState.error = errorMessage;
      });
      return newState;
    }
    case CLEAR_SCHEDULE_TASK: {
      const newState = produce(state, (draftState: IScheduleTaskState) => {
        draftState.scheduleTaskLoading = LoadState.idle;
        draftState.scheduleTask = initialScheduleTaskState["scheduleTask"];
      });
      return newState;
    }
    case CLEAR_SCHEDULE_TASK_STATE: {
      return initialScheduleTaskState;
    }
    default: {
      return state;
    }
  }
};
