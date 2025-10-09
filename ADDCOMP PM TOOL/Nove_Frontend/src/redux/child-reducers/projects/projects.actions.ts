import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { IProject } from './projects.types';

// ========== ASYNC THUNKS ==========

// Fetch all projects with query params
export const fetchProjectsAsync = createAsyncThunk<
  { list: IProject[]; totalRecords: number },
  {
    pageNo?: number;
    itemPerPage?: number;
    status?: string;
    search?: string;
    billing_company_uuid?: string;
    project_manager_uuid?: string;
  }
>(
  'projects/fetchProjectsAsync',
  async (params, thunkAPI) => {
    try {
      const queryParams = new URLSearchParams();
      if (params.pageNo) queryParams.append('pageNo', params.pageNo.toString());
      if (params.itemPerPage) queryParams.append('itemPerPage', params.itemPerPage.toString());
      if (params.status) queryParams.append('status', params.status);
      if (params.search) queryParams.append('search', params.search);
      if (params.billing_company_uuid)
        queryParams.append('billing_company_uuid', params.billing_company_uuid);
      if (params.project_manager_uuid)
        queryParams.append('project_manager_uuid', params.project_manager_uuid);

      const response = await axios.get(`/api/v1/project/get-projects?${queryParams.toString()}`);

      if (response.data.success) {
        return {
          list: response.data.data || [],
          totalRecords: response.data.totalRecords || 0,
        };
      } else {
        return thunkAPI.rejectWithValue(response.data.message || 'Failed to fetch projects');
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Fetch projects error:', error);
      return thunkAPI.rejectWithValue(error.message || 'Failed to fetch projects');
    }
  }
);

// Fetch a single project
export const fetchSingleProjectAsync = createAsyncThunk<IProject, string>(
  'projects/fetchSingleProjectAsync',
  async (project_uuid, thunkAPI) => {
    try {
      const response = await axios.get(`/api/v1/project/get-project?project_uuid=${project_uuid}`);

      if (response.data.success && response.data.data && response.data.data.length > 0) {
        return response.data.data[0];
      } else {
        return thunkAPI.rejectWithValue(response.data.message || 'Project not found');
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Fetch single project error:', error);
      return thunkAPI.rejectWithValue(error.message || 'Failed to fetch project');
    }
  }
);

// Create a new project
export const createProjectAsync = createAsyncThunk<
  IProject,
  { projectData: Partial<IProject>; callback?: (success: boolean, project?: IProject) => void }
>(
  'projects/createProjectAsync',
  async ({ projectData, callback }, thunkAPI) => {
    try {
      const response = await axios.post(`/api/v1/project/create-project`, projectData);

      if (response.data.success) {
        console.log('✅ [PROJECTS REDUX] Project created successfully');

        if (callback) {
          callback(true, response.data.data[0]);
        }

        // Refresh the projects list
        thunkAPI.dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }));

        return response.data.data[0];
      } else {
        console.error('❌ [PROJECTS REDUX] Create project failed:', response.data.message);
        
        if (callback) {
          callback(false);
        }
        
        return thunkAPI.rejectWithValue(response.data.message || 'Failed to create project');
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Create project error:', error);
      
      if (callback) {
        callback(false);
      }
      
      return thunkAPI.rejectWithValue(error.message || 'Failed to create project');
    }
  }
);

// Update a project
export const updateProjectAsync = createAsyncThunk<
  IProject,
  {
    projectData: Partial<IProject> & { project_uuid: string };
    callback?: (success: boolean, project?: IProject) => void;
  }
>(
  'projects/updateProjectAsync',
  async ({ projectData, callback }, thunkAPI) => {
    try {
      const response = await axios.put(`/api/v1/project/update-project`, projectData);

      if (response.data.success) {
        console.log('✅ [PROJECTS REDUX] Project updated successfully');

        if (callback) {
          callback(true, response.data.data[0]);
        }

        // Refresh the projects list
        thunkAPI.dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }));

        return response.data.data[0];
      } else {
        console.error('❌ [PROJECTS REDUX] Update project failed:', response.data.message);
        
        if (callback) {
          callback(false);
        }
        
        return thunkAPI.rejectWithValue(response.data.message || 'Failed to update project');
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Update project error:', error);
      
      if (callback) {
        callback(false);
      }
      
      return thunkAPI.rejectWithValue(error.message || 'Failed to update project');
    }
  }
);

// Delete a project
export const deleteProjectAsync = createAsyncThunk<
  void,
  { project_uuid: string; callback?: (success: boolean) => void }
>(
  'projects/deleteProjectAsync',
  async ({ project_uuid, callback }, thunkAPI) => {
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
        thunkAPI.dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }));

        return;
      } else {
        console.error('❌ [PROJECTS REDUX] Delete project failed:', response.data.message);
        
        if (callback) {
          callback(false);
        }
        
        return thunkAPI.rejectWithValue(response.data.message || 'Failed to delete project');
      }
    } catch (error: any) {
      console.error('❌ [PROJECTS REDUX] Delete project error:', error);
      
      if (callback) {
        callback(false);
      }
      
      return thunkAPI.rejectWithValue(error.message || 'Failed to delete project');
    }
  }
);

// ========== SYNCHRONOUS ACTIONS (will be exported from slice) ==========
// These will be defined in the reducer slice:
// - clearProjectsError
// - clearSingleProject
// - clearProjectsList
