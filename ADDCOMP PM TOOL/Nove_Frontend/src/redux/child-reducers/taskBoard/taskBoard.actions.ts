import { createAsyncThunk } from '@reduxjs/toolkit';
import axios_base_api from 'src/utils/axios-base-api';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { ITaskBaord, ITaskBoardItem } from './taskBoard.types';

// Fetch taskboard async thunk (using new endpoint)
export const fetchTaskbaordAsync = createAsyncThunk(
  'taskBoard/fetchTaskbaordAsync',
  async (
    {
      filterOptions,
      billing_company_uuid,
    }: {
      filterOptions?: {
        status?: string;
        columns?: string[];
        value?: string;
        fromDate?: string;
        toDate?: string;
        projectName?: string;
        project_uuid?: string;
      };
      billing_company_uuid?: string;
    },
    thunkAPI
  ) => {
    try {
      // Extract filter options
      const { status, columns, value, fromDate, toDate, projectName, project_uuid } =
        filterOptions || {};

      // Build query params including all filter options in backend-expected format
      let url = '/api/v1/task/get-task';
      const params = new URLSearchParams();

      if (billing_company_uuid) {
        params.append('billing_company_uuid', billing_company_uuid);
      }
      if (status && status !== '-1') {
        params.append('status', status);
      }
      // Backend expects snake_case for date params
      if (fromDate) {
        params.append('from_date', fromDate);
      }
      if (toDate) {
        params.append('to_date', toDate);
      }

      // Handle project filtering - backend expects columns and value params
      if (projectName) {
        params.append('columns', 'type_name');
        params.append('value', projectName);
      } else if (value && columns && columns.length > 0) {
        // Legacy format: columns and value params for filtering
        params.append('columns', columns.join(','));
        params.append('value', value);
      }

      // Add project UUID filter if provided
      if (project_uuid) {
        params.append('project_uuid', project_uuid);
      }

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      // Use the new /api/v1/task/get-task endpoint that returns tasks grouped by status
      const res = await axios_base_api.get(url);

      // The new endpoint returns: { message, totalRecords, data: { TODO: [], PROGRESS: [], ... } }
      const groupedData = res.data.data;

      // Transform to match expected format
      const taskBoardData: ITaskBaord = {
        assigned_to_id: null,
        TODO: groupedData.TODO || [],
        PROGRESS: groupedData.PROGRESS || [],
        HOLD: groupedData.HOLD || [],
        COMPLETED: groupedData.COMPLETED || [],
        ARCHIVE: groupedData.ARCHIVE || [],
        priority: null,
        status: 'ACTIVE',
      };

      // Apply client-side filtering if needed
      let filteredData = { ...taskBoardData };

      // Filter by status if specified
      if (status && status !== '-1') {
        Object.keys(filteredData).forEach((key) => {
          if (key !== status && Array.isArray(filteredData[key as keyof ITaskBaord])) {
            filteredData[key as keyof ITaskBaord] = [] as any;
          }
        });
      }

      // Filter by project UUID (preferred) or project name if specified
      if (project_uuid && project_uuid.length > 0) {
        console.log('📋 [TASKBOARD] Filtering by project_uuid:', project_uuid);
        Object.keys(filteredData).forEach((key) => {
          if (Array.isArray(filteredData[key as keyof ITaskBaord])) {
            filteredData[key as keyof ITaskBaord] = (
              filteredData[key as keyof ITaskBaord] as ITaskBoardItem[]
            ).filter((task) => task.type_uuid === project_uuid) as any;
          }
        });
      } else if (projectName && projectName.length > 0) {
        console.log('📋 [TASKBOARD] Filtering by project_name:', projectName);
        Object.keys(filteredData).forEach((key) => {
          if (Array.isArray(filteredData[key as keyof ITaskBaord])) {
            filteredData[key as keyof ITaskBaord] = (
              filteredData[key as keyof ITaskBaord] as ITaskBoardItem[]
            ).filter((task) =>
              task.type_name?.toLowerCase().includes(projectName.toLowerCase())
            ) as any;
          }
        });
      }

      // Filter by assignee if specified
      if (value && value.length > 0 && columns && columns.includes('assigned_to_name')) {
        Object.keys(filteredData).forEach((key) => {
          if (Array.isArray(filteredData[key as keyof ITaskBaord])) {
            filteredData[key as keyof ITaskBaord] = (
              filteredData[key as keyof ITaskBaord] as ITaskBoardItem[]
            ).filter((task) =>
              task.assignee?.some((a) =>
                a.assignee_name?.toLowerCase().includes(value.toLowerCase())
              )
            ) as any;
          }
        });
      }

      return filteredData;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch taskboard',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch taskboard');
    }
  }
);

// Upsert taskboard async thunk
export const upsertTaskBoardAsync = createAsyncThunk(
  'taskBoard/upsertTaskBoardAsync',
  async (
    {
      taskBoardItem,
      mode,
      status,
    }: {
      taskBoardItem: ITaskBoardItem;
      mode: 'update' | 'new' | 'delete';
      status?: ITaskBoardItem['status'];
    },
    thunkAPI
  ) => {
    try {
      const { id, create_ts, insert_ts, ...payload } = taskBoardItem;
      const response = await axios_base_api.post('/api/v1/task/upsert-task', payload);
      return {
        data: response.data.data,
        mode,
        status: status || taskBoardItem.status,
      };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err?.response?.data?.message || 'Failed to upsert task',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err?.response?.data?.message || 'Failed to upsert task');
    }
  }
);

// Edit taskboard async thunk
export const editTaskboardAsync = createAsyncThunk(
  'taskBoard/editTaskboardAsync',
  async (
    {
      task,
      key,
    }: {
      task: ITaskBoardItem;
      key: 'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED';
    },
    thunkAPI
  ) => {
    try {
      const { id, create_ts, insert_ts, ...payload } = task;
      const response = await axios_base_api.post('/api/v1/task/upsert-task', payload);
      return {
        data: response.data.data,
        mode: 'update' as const,
        status: task.status,
        key,
      };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to edit task',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to edit task');
    }
  }
);

// Get task count utility function (not a thunk since it doesn't dispatch actions)
export const getTaskCount = async (billing_company_uuid: string) => {
  let url = `/api/v1/task/get-task-count?`;

  if (billing_company_uuid) {
    url += `&billing_company_uuid=${billing_company_uuid}`;
  }
  const res = await axios_base_api.get(url);

  const dataObj = res.data.data.reduce((acc: any, curr: any) => {
    acc[curr.status] = curr.count;
    return acc;
  }, {});
  return dataObj;
};

// Re-export synchronous actions from reducer
export { fetchTaskboardSuccess } from './taskBoard.reducer';
