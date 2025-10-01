import { ILoadState } from "src/redux/store.enums";
import { ITaskState } from "./tasks.types";

export const defaultTaskState: ITaskState = {
  dailyTasks: {
    loading: ILoadState.idle,
    data: [],
    total: 0,
    error: null,
  },
  tasks: {
    loading: ILoadState.idle,
    data: [],
    total: 0,
    error: null,
  },
  selectedDailyTask: {
    loading: ILoadState.idle,
    data: null,
    error: null,
  },
  selectedTask: {
    loading: ILoadState.idle,
    data: null,
    error: null,
  },
};
