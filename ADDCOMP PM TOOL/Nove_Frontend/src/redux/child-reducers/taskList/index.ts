import { ActionType } from 'typesafe-actions';

import * as Actions from './taskList.actions';

export type TaskListActions = ActionType<typeof Actions>;

export * from './taskList.actions';
export * from './taskList.reducer';
export * from './taskList.types';
export * from './taskList.state';
