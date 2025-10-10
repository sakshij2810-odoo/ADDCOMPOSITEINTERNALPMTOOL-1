import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { ILoadState } from 'src/redux/store.enums';
import { IProject } from './projects.types';

// ========== ASYNC THUNKS ==========

// Async action to fetch all projects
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
>('projects/fetchProjectsAsync', async (params, thunkAPI) => {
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
      const list: IProject[] = response.data.data;
      const totalRecords = response.data.totalRecords || 0;

      return { list, totalRecords };
    } else {
      return thunkAPI.rejectWithValue(response.data.message || 'Failed to fetch projects');
    }
  } catch (error: any) {
    console.error('❌ [PROJECTS REDUX] Fetch projects error:', error);
    return thunkAPI.rejectWithValue(error.message || 'Failed to fetch projects');
  }
});

// Async action to fetch a single project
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

// Async action to create a new project
export const createProjectAsync = createAsyncThunk<
  IProject,
  {
    projectData: Partial<IProject>;
    callback?: (success: boolean, project?: IProject) => void;
  }
>('projects/createProjectAsync', async ({ projectData, callback }, thunkAPI) => {
  try {
    const backendPayload = projectData;
    const response = await axios.post(`/api/v1/project/create-project`, backendPayload);

    if (response.data.success) {
      console.log('✅ [PROJECTS REDUX] Project created successfully');
      const createdProject = response.data.data[0];

      if (callback) {
        callback(true, createdProject);
      }

      // Refresh the projects list
      thunkAPI.dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }));

      return createdProject;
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
});

// Async action to update a project
export const updateProjectAsync = createAsyncThunk<
  IProject,
  {
    projectData: Partial<IProject> & { project_uuid: string };
    callback?: (success: boolean, project?: IProject) => void;
  }
>('projects/updateProjectAsync', async ({ projectData, callback }, thunkAPI) => {
  try {
    const backendPayload = projectData;
    const response = await axios.put(`/api/v1/project/update-project`, backendPayload);

    if (response.data.success) {
      console.log('✅ [PROJECTS REDUX] Project updated successfully');
      const updatedProject = response.data.data[0];

      if (callback) {
        callback(true, updatedProject);
      }

      // Refresh the projects list
      thunkAPI.dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }));

      return updatedProject;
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
});

// Async action to upsert a project (create or update)
export const upsertProjectAsync = createAsyncThunk<
  IProject,
  {
    projectData: Partial<IProject>;
    callback?: (success: boolean, project?: IProject) => void;
  }
>('projects/upsertProjectAsync', async ({ projectData, callback }, thunkAPI) => {
  try {
    const backendPayload = projectData;
    const response = await axios.post(`/api/v1/project/upsert-project`, backendPayload);

    if (response.data.success) {
      const isUpdate = !!projectData.project_uuid;
      console.log(`✅ [PROJECTS REDUX] Project ${isUpdate ? 'updated' : 'created'} successfully via upsert`);
      const upsertedProject = response.data.data[0];

      if (callback) {
        callback(true, upsertedProject);
      }

      // Refresh the projects list
      thunkAPI.dispatch(fetchProjectsAsync({ pageNo: 1, itemPerPage: 10 }));

      return upsertedProject;
    } else {
      console.error('❌ [PROJECTS REDUX] Upsert project failed:', response.data.message);

      if (callback) {
        callback(false);
      }

      return thunkAPI.rejectWithValue(response.data.message || 'Failed to upsert project');
    }
  } catch (error: any) {
    console.error('❌ [PROJECTS REDUX] Upsert project error:', error);

    if (callback) {
      callback(false);
    }

    return thunkAPI.rejectWithValue(error.message || 'Failed to upsert project');
  }
});

// Async action to delete a project
export const deleteProjectAsync = createAsyncThunk<
  string,
  {
    project_uuid: string;
    callback?: (success: boolean) => void;
  }
>('projects/deleteProjectAsync', async ({ project_uuid, callback }, thunkAPI) => {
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

      return project_uuid;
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
});
