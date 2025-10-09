import { ActionType, getType } from 'typesafe-actions';
import { IProjectState } from './projects.types';
import { initialProjectState } from './projects.state';
import * as projectsActions from './projects.actions';
import { ILoadState } from 'src/redux/store.enums';
import { IStoreState } from 'src/redux/store.types';

export type ProjectsAction = ActionType<typeof projectsActions>;

export const projectsReducer = (
  state: IStoreState['projectList'] = initialProjectState,
  action: ProjectsAction
): IProjectState => {
  switch (action.type) {
    case getType(projectsActions.setProjectsLoading):
      return {
        ...state,
        loading: action.payload,
      };

    case getType(projectsActions.setProjectsList):
      return {
        ...state,
        list: action.payload.list,
        totalRecords: action.payload.totalRecords,
        loading: ILoadState.pending,
      };

    case getType(projectsActions.setProjectLoading):
      return {
        ...state,
        projectLoading: action.payload,
      };

    case getType(projectsActions.setSingleProject):
      return {
        ...state,
        project: action.payload,
        projectLoading: ILoadState.succeeded,
      };

    case getType(projectsActions.setProjectsError):
      return {
        ...state,
        error: action.payload,
        loading: ILoadState.failed,
      };

    case getType(projectsActions.clearProjectsError):
      return {
        ...state,
        error: null,
      };

    default:
      return state;
  }
};
