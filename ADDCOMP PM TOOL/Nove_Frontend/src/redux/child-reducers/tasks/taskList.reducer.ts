import { Reducer } from "redux";
import { ITaskListState, initialTaskListState, LoadState, initialTaskListItem } from "./taskList.types";
import {
  FETCH_TASK_LIST_PROGRESS,
  FETCH_TASK_LIST_SUCCESS,
  FETCH_TASK_LIST_FAILED,
  FETCH_SINGLE_TASK_PROGRESS,
  FETCH_SINGLE_TASK_SUCCESS,
  FETCH_SINGLE_TASK_FAILED,
  FETCH_SUB_TASK_LIST_PROGRESS,
  FETCH_SUB_TASK_LIST_SUCCESS,
  FETCH_SUB_TASK_LIST_FAILED,
  UPSERT_TASK_SUCCESS,
  UPSERT_SUB_TASK_SUCCESS,
  CLEAR_SINGLE_TASK_LIST_ITEM,
  CLEAR_TASK_LIST_ITEM,
  CLEAR_SUB_TASK_LIST_ITEM,
  CLEAR_TASK_LIST_STATE,
} from "./taskList.actions";

export const taskListReducer: Reducer<ITaskListState> = (
  state = initialTaskListState,
  action: any
) => {
  switch (action.type) {
    case FETCH_TASK_LIST_PROGRESS:
      return {
        ...state,
        loading: LoadState.InProgress,
      };

    case FETCH_TASK_LIST_SUCCESS:
      return {
        ...state,
        loading: LoadState.Loaded,
        list: action.payload.data,
        totalRecords: action.payload.totalRecords,
      };

    case FETCH_TASK_LIST_FAILED:
      return {
        ...state,
        loading: LoadState.Failed,
      };

    case FETCH_SINGLE_TASK_PROGRESS:
      return {
        ...state,
        TaskListLoading: LoadState.InProgress,
      };

    case FETCH_SINGLE_TASK_SUCCESS:
      return {
        ...state,
        TaskListLoading: LoadState.Loaded,
        TaskListItem: action.payload.data,
      };

    case FETCH_SINGLE_TASK_FAILED:
      return {
        ...state,
        TaskListLoading: LoadState.Failed,
      };

    case FETCH_SUB_TASK_LIST_PROGRESS:
      return {
        ...state,
        subTaskListLoading: LoadState.InProgress,
      };

    case FETCH_SUB_TASK_LIST_SUCCESS:
      return {
        ...state,
        subTaskListLoading: LoadState.Loaded,
        subTaskList: action.payload.data,
        subTaskListTotalRecords: action.payload.totalRecords,
      };

    case FETCH_SUB_TASK_LIST_FAILED:
      return {
        ...state,
        subTaskListLoading: LoadState.Failed,
      };

    case UPSERT_TASK_SUCCESS:
      return {
        ...state,
        loading: LoadState.Loaded,
        list: state.list.map((task) =>
          task.task_uuid === action.payload.task_uuid ? action.payload : task
        ),
      };

    case UPSERT_SUB_TASK_SUCCESS:
      return {
        ...state,
        subTaskListLoading: LoadState.Loaded,
        subTaskList: state.subTaskList.map((task) =>
          task.task_uuid === action.payload.task_uuid ? action.payload : task
        ),
      };

    case CLEAR_SINGLE_TASK_LIST_ITEM:
      return {
        ...state,
        TaskListLoading: LoadState.NotLoaded,
        TaskListItem: initialTaskListItem,
      };

    case CLEAR_TASK_LIST_ITEM:
      return {
        ...state,
        loading: LoadState.NotLoaded,
        list: [],
      };

    case CLEAR_SUB_TASK_LIST_ITEM:
      return {
        ...state,
        subTaskListLoading: LoadState.NotLoaded,
        subTaskList: [],
      };

    case CLEAR_TASK_LIST_STATE:
      return initialTaskListState;

    default:
      return state;
  }
};
