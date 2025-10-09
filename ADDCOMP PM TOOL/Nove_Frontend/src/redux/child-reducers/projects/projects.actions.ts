import axios from 'axios';
import { Dispatch } from 'redux';
import { createAction } from 'typesafe-actions';
import { ILoadState } from 'src/redux/store.enums';
import { IProject } from './projects.types';

// Action types
export const SET_PROJECTS_LOADING = 'SET_PROJECTS_LOADING';
export const SET_PROJECTS_LIST = 'SET_PROJECTS_LIST';
export const SET_PROJECT_LOADING = 'SET_PROJECT_LOADING';
export const SET_SINGLE_PROJECT = 'SET_SINGLE_PROJECT';
export const SET_PROJECTS_ERROR = 'SET_PROJECTS_ERROR';
export const CLEAR_PROJECTS_ERROR = 'CLEAR_PROJECTS_ERROR';

// Action creators
export const setProjectsLoading = createAction(SET_PROJECTS_LOADING)<ILoadState>();
export const setProjectsList = createAction(SET_PROJECTS_LIST)<{
  list: IProject[];
  totalRecords: number;
}>();
export const setProjectLoading = createAction(SET_PROJECT_LOADING)<ILoadState>();
export const setSingleProject = createAction(SET_SINGLE_PROJECT)<IProject>();
export const setProjectsError = createAction(SET_PROJECTS_ERROR)<string>();
export const clearProjectsError = createAction(CLEAR_PROJECTS_ERROR)();

// Async action to fetch all projects
export const fetchProjectsAsync = (params: {
  pageNo?: number;
  itemPerPage?: number;
  status?: string;
  search?: string;
  billing_company_uuid?: string;
  project_manager_uuid?: string;
}) => {
  return async (dispatch: Dispatch) => {
    try {
      dispatch(setProjectsLoading(ILoadState.loading));

      const queryParams = new URLSearchParams();
      if (params.pageNo) queryParams.append('pageNo', params.pageNo.toString());
      if (params.itemPerPage) queryParams.append('itemPerPage', params.itemPerPage.toString());
      if (params.status) queryParams.append('status', params.status);
      if (params.search) queryParams.append('search', params.search);
      if (params.billing_company_uuid) queryParams.append('billing_company_uuid', params.billing_company_uuid);
      if (params.project_manager_uuid) queryParams.append('project_manager_uuid', params.project_manager_uuid);

      const response = await axios.get(
        `/api/v1/project/get-projects?${queryParams.toString()}`
      );

      if (response.data.success) {
        dispatch(
          setProjectsList({
            list: response.data.data || [],
            totalRecords: response.data.totalRecords || 0,
          })
        );
        dispatch(setProjectsLoading(ILoadState.loaded));
      } else {
        dispatch(setProjectsError(response.data.message || 'Failed to fetch projects'));
        dispatch(setProjectsLoading(ILoadState.error));
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Fetch projects error:', error);
      dispatch(setProjectsError(error.message || 'Failed to fetch projects'));
      dispatch(setProjectsLoading(ILoadState.error));
    }
  };
};

// Async action to fetch a single project
export const fetchSingleProjectAsync = (project_uuid: string) => {
  return async (dispatch: Dispatch) => {
    try {
      dispatch(setProjectLoading(ILoadState.loading));

      const response = await axios.get(
        `/api/v1/project/get-project?project_uuid=${project_uuid}`
      );

      if (response.data.success && response.data.data && response.data.data.length > 0) {
        dispatch(setSingleProject(response.data.data[0]));
        dispatch(setProjectLoading(ILoadState.loaded));
      } else {
        dispatch(setProjectsError(response.data.message || 'Project not found'));
        dispatch(setProjectLoading(ILoadState.error));
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Fetch single project error:', error);
      dispatch(setProjectsError(error.message || 'Failed to fetch project'));
      dispatch(setProjectLoading(ILoadState.error));
    }
  };
};

// Async action to create a new project
export const createProjectAsync = (
  projectData: Partial<IProject>,
  callback?: (success: boolean, project?: IProject) => void
) => {
  return async (dispatch: Dispatch) => {
    try {
      const response = await axios.post(
        `/api/v1/project/create-project`,
        projectData
      );

      if (response.data.success) {
        console.log('✅ [PROJECTS REDUX] Project created successfully');
        
        if (callback) {
          callback(true, response.data.data[0]);
        }
        
        // Refresh the projects list
        dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }) as any);
      } else {
        console.error('❌ [PROJECTS REDUX] Create project failed:', response.data.message);
        dispatch(setProjectsError(response.data.message || 'Failed to create project'));
        
        if (callback) {
          callback(false);
        }
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Create project error:', error);
      dispatch(setProjectsError(error.message || 'Failed to create project'));
      
      if (callback) {
        callback(false);
      }
    }
  };
};

// Async action to update a project
export const updateProjectAsync = (
  projectData: Partial<IProject> & { project_uuid: string },
  callback?: (success: boolean, project?: IProject) => void
) => {
  return async (dispatch: Dispatch) => {
    try {
      const response = await axios.put(
        `/api/v1/project/update-project`,
        projectData
      );

      if (response.data.success) {
        console.log('✅ [PROJECTS REDUX] Project updated successfully');
        
        if (callback) {
          callback(true, response.data.data[0]);
        }
        
        // Refresh the projects list
        dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }) as any);
      } else {
        console.error('❌ [PROJECTS REDUX] Update project failed:', response.data.message);
        dispatch(setProjectsError(response.data.message || 'Failed to update project'));
        
        if (callback) {
          callback(false);
        }
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Update project error:', error);
      dispatch(setProjectsError(error.message || 'Failed to update project'));
      
      if (callback) {
        callback(false);
      }
    }
  };
};

// Async action to delete a project
export const deleteProjectAsync = (
  project_uuid: string,
  callback?: (success: boolean) => void
) => {
  return async (dispatch: Dispatch) => {
    try {
      const response = await axios.delete(
        `/api/v1/project/delete-project?project_uuid=${project_uuid}`
      );

      if (response.data.success) {
        console.log('✅ [PROJECTS REDUX] Project deleted successfully');
        
        if (callback) {
          callback(true);
        }
        
        // Refresh the projects list
        dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }) as any);
      } else {
        console.error('❌ [PROJECTS REDUX] Delete project failed:', response.data.message);
        dispatch(setProjectsError(response.data.message || 'Failed to delete project'));
        
        if (callback) {
          callback(false);
        }
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Delete project error:', error);
      dispatch(setProjectsError(error.message || 'Failed to delete project'));
      
      if (callback) {
        callback(false);
      }
    }
  };
};
