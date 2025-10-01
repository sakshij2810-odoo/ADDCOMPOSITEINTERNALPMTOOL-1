import { ILoadState } from "src/redux/store.enums";
import { ITaskState, DailyTaskStatus } from "./tasks.types";
import { defaultTaskState } from "./tasks.state";
import {
  FETCH_DAILY_TASKS_REQUEST,
  FETCH_DAILY_TASKS_SUCCESS,
  FETCH_DAILY_TASKS_FAILURE,
  FETCH_DAILY_TASK_BY_ID_REQUEST,
  FETCH_DAILY_TASK_BY_ID_SUCCESS,
  FETCH_DAILY_TASK_BY_ID_FAILURE,
  CREATE_DAILY_TASK_REQUEST,
  CREATE_DAILY_TASK_SUCCESS,
  CREATE_DAILY_TASK_FAILURE,
  UPDATE_DAILY_TASK_REQUEST,
  UPDATE_DAILY_TASK_SUCCESS,
  UPDATE_DAILY_TASK_FAILURE,
  DELETE_DAILY_TASK_REQUEST,
  DELETE_DAILY_TASK_SUCCESS,
  DELETE_DAILY_TASK_FAILURE,
  START_DAILY_TASK_REQUEST,
  START_DAILY_TASK_SUCCESS,
  START_DAILY_TASK_FAILURE,
  COMPLETE_DAILY_TASK_REQUEST,
  COMPLETE_DAILY_TASK_SUCCESS,
  COMPLETE_DAILY_TASK_FAILURE,
  FETCH_TASKS_REQUEST,
  FETCH_TASKS_SUCCESS,
  FETCH_TASKS_FAILURE,
  CLEAR_SELECTED_DAILY_TASK,
  CLEAR_SELECTED_TASK,
} from "./tasks.actions";

type TaskAction = {
  type: string;
  payload?: any;
};

export const tasksReducer = (state: ITaskState = defaultTaskState, action: TaskAction): ITaskState => {
  switch (action.type) {
    case FETCH_DAILY_TASKS_REQUEST:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          loading: ILoadState.loading,
          error: null,
        },
      };

    case FETCH_DAILY_TASKS_SUCCESS:
      return {
        ...state,
        dailyTasks: {
          loading: ILoadState.loaded,
          data: action.payload.dailyTasks,
          total: action.payload.total,
          error: null,
        },
      };

    case FETCH_DAILY_TASKS_FAILURE:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          loading: ILoadState.error,
          error: action.payload,
        },
      };

    case FETCH_DAILY_TASK_BY_ID_REQUEST:
      return {
        ...state,
        selectedDailyTask: {
          ...state.selectedDailyTask,
          loading: ILoadState.loading,
          error: null,
        },
      };

    case FETCH_DAILY_TASK_BY_ID_SUCCESS:
      return {
        ...state,
        selectedDailyTask: {
          loading: ILoadState.loaded,
          data: action.payload,
          error: null,
        },
      };

    case FETCH_DAILY_TASK_BY_ID_FAILURE:
      return {
        ...state,
        selectedDailyTask: {
          ...state.selectedDailyTask,
          loading: ILoadState.error,
          error: action.payload,
        },
      };

    case CREATE_DAILY_TASK_SUCCESS:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          data: [action.payload, ...state.dailyTasks.data],
          total: state.dailyTasks.total + 1,
        },
      };

    case UPDATE_DAILY_TASK_SUCCESS:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          data: state.dailyTasks.data.map((task) =>
            task.id === action.payload.id ? action.payload : task
          ),
        },
        selectedDailyTask: {
          ...state.selectedDailyTask,
          data: state.selectedDailyTask.data?.id === action.payload.id
            ? action.payload
            : state.selectedDailyTask.data,
        },
      };

    case DELETE_DAILY_TASK_SUCCESS:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          data: state.dailyTasks.data.filter((task) => task.id !== action.payload),
          total: state.dailyTasks.total - 1,
        },
      };

    case START_DAILY_TASK_SUCCESS:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          data: state.dailyTasks.data.map((task) =>
            task.id === action.payload
              ? {
                  ...task,
                  status: DailyTaskStatus.IN_PROGRESS,
                  startedAt: new Date().toISOString(),
                }
              : task
          ),
        },
      };

    case COMPLETE_DAILY_TASK_SUCCESS:
      return {
        ...state,
        dailyTasks: {
          ...state.dailyTasks,
          data: state.dailyTasks.data.map((task) =>
            task.id === action.payload
              ? {
                  ...task,
                  status: DailyTaskStatus.COMPLETED,
                  completedAt: new Date().toISOString(),
                }
              : task
          ),
        },
      };

    case FETCH_TASKS_REQUEST:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          loading: ILoadState.loading,
          error: null,
        },
      };

    case FETCH_TASKS_SUCCESS:
      return {
        ...state,
        tasks: {
          loading: ILoadState.loaded,
          data: action.payload.tasks,
          total: action.payload.total,
          error: null,
        },
      };

    case FETCH_TASKS_FAILURE:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          loading: ILoadState.error,
          error: action.payload,
        },
      };

    case CLEAR_SELECTED_DAILY_TASK:
      return {
        ...state,
        selectedDailyTask: defaultTaskState.selectedDailyTask,
      };

    case CLEAR_SELECTED_TASK:
      return {
        ...state,
        selectedTask: defaultTaskState.selectedTask,
      };

    default:
      return state;
  }
};
