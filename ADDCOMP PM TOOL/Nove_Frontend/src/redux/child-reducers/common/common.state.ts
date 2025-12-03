// common.state.ts
import { ILoadState } from 'src/redux/store.enums';
import { ICommonState } from './common.types';

export const defaultCommonState: ICommonState = {
  policies: {
    list: [],
    loadState: ILoadState.idle,
  },
  generalHistory: {
    list: [],
    loading: ILoadState.idle,
  },
  activityComment: {
    list: [],
    loading: ILoadState.idle,
  },
  recordCounts: {
    list: [],
    loading: ILoadState.idle,
  },
  columns: {
    loading: ILoadState.idle,
    data: [],
    error: null,
  },
  endPointsByModule: {
    loading: ILoadState.idle,
    data: {},
    error: null,
  },
  modules: {
    tableNames: {
      loading: ILoadState.idle,
      data: [],
      error: null,
    },
    tableViews: {
      loading: ILoadState.idle,
      data: [],
      error: null,
    },
  },
  taskStatuses: {
    loading: ILoadState.idle,
    data: [],
    error: null,
  },
  projectStatuses: {
    loading: ILoadState.idle,
    data: [],
    error: null,
  },
};
