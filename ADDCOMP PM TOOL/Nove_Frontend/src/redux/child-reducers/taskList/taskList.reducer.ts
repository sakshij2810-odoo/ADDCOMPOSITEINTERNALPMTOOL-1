import { produce } from 'immer';

import { ILoadState as LoadState } from 'src/redux/store.enums';

import { initialTaskListState } from './taskList.state';
import {
  CLEAR_SINGLE_TASK_LIST_ITEM,
  CLEAR_SUB_TASK_LIST_ITEM,
  CLEAR_TASK_LIST_ITEM,
  CLEAR_TASK_LIST_STATE,
  FETCH_PROJECT_TASK_LIST_FAILED,
  FETCH_PROJECT_TASK_LIST_PROGRESS,
  FETCH_PROJECT_TASK_LIST_SUCCESS,
  FETCH_SINGLE_TASK_FAILED,
  FETCH_SINGLE_TASK_PROGRESS,
  FETCH_SINGLE_TASK_SUCCESS,
  FETCH_SUB_TASK_LIST_FAILED,
  FETCH_SUB_TASK_LIST_PROGRESS,
  FETCH_SUB_TASK_LIST_SUCCESS,
  FETCH_TASK_LIST_FAILED,
  FETCH_TASK_LIST_PROGRESS,
  FETCH_TASK_LIST_SUCCESS,
  UPSERT_PROJECT_SUB_TASK_SUCCESS,
  UPSERT_PROJECT_TASK_SUCCESS,
} from './taskList.actions';
import { TaskListActions } from '.';
import { IStoreState } from 'src/redux/store.types';

export const taskListReducer = (
  state: IStoreState['taskList'] = initialTaskListState,
  action: TaskListActions
) => {
  switch (action.type) {
    case FETCH_TASK_LIST_PROGRESS: {
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_TASK_LIST_SUCCESS: {
      const { data, totalRecords } = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.pending;
        draftState.list = data;
        draftState.totalRecords = totalRecords;
      });
      return newState;
    }
    case FETCH_TASK_LIST_FAILED: {
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_PROJECT_TASK_LIST_PROGRESS: {
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_PROJECT_TASK_LIST_SUCCESS: {
      const { data, totalRecords } = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.succeeded;
        draftState.list = data;
        draftState.totalRecords = totalRecords;
      });
      return newState;
    }
    case FETCH_PROJECT_TASK_LIST_FAILED: {
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.pending;
      });
      return newState;
    }

    case UPSERT_PROJECT_TASK_SUCCESS: {
      const data = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.succeeded;
        draftState.list = draftState.list.map((row) => {
          if (row.task_uuid === data.task_uuid) return data;
          return row;
        });
      });
      return newState;
    }
    case UPSERT_PROJECT_SUB_TASK_SUCCESS: {
      const data = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.succeeded;
        draftState.subTaskList = draftState.subTaskList.map((row) => {
          if (row.task_uuid === data.task_uuid) return data;
          return row;
        });
      });
      return newState;
    }

    case FETCH_SUB_TASK_LIST_PROGRESS: {
      const newState = produce(state, (draftState) => {
        draftState.subTaskListLoading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_SUB_TASK_LIST_SUCCESS: {
      const { data, totalRecords } = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.subTaskListLoading = LoadState.succeeded;
        draftState.subTaskList = data;
        draftState.subTaskListTotalRecords = totalRecords;
      });
      return newState;
    }
    case FETCH_SUB_TASK_LIST_FAILED: {
      const newState = produce(state, (draftState) => {
        draftState.subTaskListLoading = LoadState.pending;
      });
      return newState;
    }

    case FETCH_SINGLE_TASK_PROGRESS: {
      const newState = produce(state, (draftState) => {
        draftState.TaskListLoading = LoadState.pending;
      });
      return newState;
    }
    case FETCH_SINGLE_TASK_SUCCESS: {
      const { data } = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.TaskListLoading = LoadState.succeeded;
        draftState.TaskListItem = data;
      });
      return newState;
    }
    case FETCH_SINGLE_TASK_FAILED: {
      const newState = produce(state, (draftState) => {
        draftState.TaskListLoading = LoadState.pending;
      });
      return newState;
    }
    case CLEAR_SINGLE_TASK_LIST_ITEM: {
      const newState = produce(state, (draftState) => {
        draftState.TaskListLoading = LoadState.pending;
        draftState.TaskListItem = initialTaskListState['TaskListItem'];
      });
      return newState;
    }
    case CLEAR_TASK_LIST_ITEM: {
      const newState = produce(state, (draftState) => {
        draftState.TaskListLoading = LoadState.pending;
        draftState.list = initialTaskListState['list'];
      });
      return newState;
    }
    case CLEAR_SUB_TASK_LIST_ITEM: {
      const newState = produce(state, (draftState) => {
        draftState.subTaskListLoading = LoadState.pending;
        draftState.subTaskList = initialTaskListState['subTaskList'];
      });
      return newState;
    }
    case CLEAR_TASK_LIST_STATE: {
      return initialTaskListState;
    }
    default: {
      return state;
    }
  }
};
