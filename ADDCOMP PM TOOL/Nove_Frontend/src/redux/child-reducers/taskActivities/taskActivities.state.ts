import type { ITaskActivitiesState } from './taskActivities.types';

export const defaultTaskActivityState: ITaskActivitiesState = {
  list: [],
  loading: false,
  error: null,
};
