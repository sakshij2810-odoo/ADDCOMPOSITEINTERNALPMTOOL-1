import { ActionType } from 'typesafe-actions';
import * as Actions from './comments.actions';
type Actions = typeof Actions;

export type CommentActions = ActionType<Actions>;

export * from './comments.actions';
export * from './comments.reducer';
export * from './comments.state';
export * from './comments.types';
