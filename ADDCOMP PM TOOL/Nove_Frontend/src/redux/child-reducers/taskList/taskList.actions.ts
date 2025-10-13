import { createAsyncThunk } from '@reduxjs/toolkit';
import axios_base_api from 'src/utils/axios-base-api';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { getSearchQueryParams as getSearchQuery } from 'src/redux/store.utils';
import { ITaskListItem, IAssignee } from './taskList.types';
import { omit } from 'lodash';
import { getUniqueId } from 'src/helpers';
import { IFileUpload } from 'src/mui-components/FileUpload/FileUpload.type';
import { ISearchQueryParamsV2 } from 'src/redux/store.types';
import { IDataTableV2DateState } from 'src/mui-components/TableV2/preDefinedPlugins/DataTableV2Date/DataTableV2Date.types';
import { IDatatableV2AdvancedSearchFilter } from 'src/mui-components/TableV2/preDefinedPlugins/SearchFilter/SearchFilter.types';

// Mapper utility to transform backend task data to frontend ITaskListItem interface
const mapBackendTaskToFrontend = (backendTask: any): ITaskListItem => {
  // Transform upload files to IFileUpload[] format
  const attachments: IFileUpload[] = [];
  const uploadFiles = backendTask.upload_file;

  // Handle different upload file formats: null, string, or array
  let filePathsArray: string[] = [];
  if (uploadFiles) {
    if (typeof uploadFiles === 'string') {
      filePathsArray = [uploadFiles];
    } else if (Array.isArray(uploadFiles)) {
      filePathsArray = uploadFiles;
    }
  }

  for (const item of filePathsArray) {
    attachments.push({
      file: null,
      key: getUniqueId(),
      path: item,
      type: 'LOCAL',
    });
  }

  return {
    task_uuid: backendTask.task_module_wise_uuid || backendTask.task_uuid || '',
    type: backendTask.module_name === 'PROJECT' ? 'project' : 'project',
    type_name: backendTask.type_name || backendTask.module_name || '',
    type_uuid: backendTask.module_reference_code_or_id || backendTask.type_uuid || '',
    title: backendTask.task_name || backendTask.title || '',
    description: backendTask.description || null,
    due_date: backendTask.due_date || null,
    upload_file: attachments,
    priority: backendTask.task_priority || backendTask.priority || 'MEDIUM',
    time_taken: backendTask.time_taken || null,
    estimated_time: backendTask.estimated_time || '0',
    schedule_date: backendTask.schedule_date || null,
    schedule_status: backendTask.schedule_status || 'UNFLAGGED',
    expected_time: backendTask.expected_time || '0',
    category_name: backendTask.category_name || null,
    category_uuid: backendTask.category_uuid || null,
    project_manager: backendTask.project_manager || null,
    project_manager_uuid: backendTask.project_manager_uuid || null,
    assignee:
      backendTask.assignee ||
      (backendTask.assigned_to_uuid
        ? [
            {
              assignee_uuid: backendTask.assigned_to_uuid,
              assignee_name: backendTask.assigned_to_name || 'Unknown',
              assignee_email: backendTask.assigned_to_email || '',
            },
          ]
        : []),
    created_by_name: backendTask.created_by_name || null,
    created_by_uuid: backendTask.created_by_uuid || null,
    billing_company_uuid: backendTask.billing_company_uuid || null,
    billing_company_name: backendTask.billing_company_name || null,
    billing_company_branch_uuid: backendTask.billing_company_branch_uuid || null,
    billing_company_branch_name: backendTask.billing_company_branch_name || null,
    status: backendTask.status || 'TODO',
    is_expanded: backendTask.is_expanded || 0,
    parent_uuid: backendTask.parent_uuid,
    subtasks: backendTask.subtasks,
    create_ts: backendTask.create_ts || backendTask.date_created,
    insert_ts: backendTask.insert_ts,
    rowId: backendTask.task_module_wise_uuid || backendTask.task_uuid || backendTask.rowId,
  };
};

// Mapper utility to transform frontend task data to backend format
const mapFrontendTaskToBackend = (frontendTask: ITaskListItem) => {
  const assignee_uuids = frontendTask.assignee?.map((a) => a.assignee_uuid) || [];
  const uploadFilePaths = frontendTask.upload_file?.map((file) => file.path) || [];

  return {
    task_module_wise_uuid: frontendTask.task_uuid || null,
    task_name: frontendTask.title,
    module_name: frontendTask.type_name,
    module_reference_code_or_id: frontendTask.type_uuid,
    description: frontendTask.description,
    due_date: frontendTask.due_date,
    upload_file: uploadFilePaths,
    task_priority: frontendTask.priority,
    time_taken: frontendTask.time_taken,
    estimated_time: frontendTask.estimated_time,
    schedule_date: frontendTask.schedule_date,
    schedule_status: frontendTask.schedule_status,
    expected_time: frontendTask.expected_time,
    category_uuid: frontendTask.category_uuid,
    project_manager_uuid: frontendTask.project_manager_uuid,
    assignee_uuids,
    billing_company_uuid: frontendTask.billing_company_uuid,
    billing_company_branch_uuid: frontendTask.billing_company_branch_uuid,
    status: frontendTask.status,
    parent_uuid: frontendTask.parent_uuid,
  };
};

// ========== ASYNC THUNKS ==========

// Fetch task list with query params
export const fetchTaskListAsync = createAsyncThunk<
  { data: ITaskListItem[]; totalRecords: number },
  {
    queryParams: ISearchQueryParamsV2;
    billing_company_uuid: string;
    projectName?: string;
    assignTo?: string[];
  }
>(
  'taskList/fetchTaskListAsync',
  async ({ queryParams, billing_company_uuid, projectName, assignTo }, thunkAPI) => {
    try {
      const searchQuery = getSearchQuery(queryParams);
      let url = `/api/v1/task/get-task-list${searchQuery}`;
      
      if (projectName && projectName.length > 0) {
        url += `&project_uuid=${projectName}`;
      }
      if (assignTo && assignTo.length > 0) {
        url += `&assignee_uuid=${JSON.stringify(assignTo)}`;
      }
      
      const res = await axios_base_api.get(url);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      return { data, totalRecords };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch task list',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch task list');
    }
  }
);

// Fetch task list with advanced filtering (new version)
export const fetchTaskListNewAsync = createAsyncThunk<
  { data: ITaskListItem[]; totalRecords: number },
  {
    pageNumber: number;
    rowsInPerPage: number;
    limit: number;
    date: IDataTableV2DateState['dates'];
    searchValue: IDatatableV2AdvancedSearchFilter;
    billing_company_uuid: string;
    searchState: { [key: string]: any };
    assignTo?: string[];
  }
>(
  'taskList/fetchTaskListNewAsync',
  async (
    { pageNumber, rowsInPerPage, limit, date, searchValue, billing_company_uuid, searchState, assignTo },
    thunkAPI
  ) => {
    try {
      const { status, ...restSearchState } = searchState || {};
      const allFilters: any[] = [];

      if (status && status.length > 0) {
        allFilters.push({
          column: ['status'],
          operator: 'IN',
          value: status,
          logicalOperator: 'AND',
        });
      }

      if (searchValue && searchValue.length > 0) {
        allFilters.push(...searchValue);
      }

      for (const [key, value] of Object.entries(restSearchState)) {
        if (value !== '' && value !== null) {
          let filterObj = {
            column: [key],
            operator: 'CONTAINS',
            value,
            logicalOperator: 'AND',
          };
          if (key === 'transaction_date') {
            filterObj.value = value + '-';
          }
          allFilters.push(filterObj);
        }
      }

      let finalUrl = `/api/v1/task/get-task-list?pageNo=${pageNumber}&pageLimit=${limit}&itemPerPage=${rowsInPerPage}&from_date=${date.fromDate}&to_date=${date.toDate}`;
      
      if (allFilters.length > 0) {
        const encoded = encodeURIComponent(JSON.stringify(allFilters, null, 2));
        finalUrl += `&advanceFilter=${encoded}`;
      }
      
      if (assignTo && assignTo.length > 0) {
        finalUrl += `&assignee_uuid=${assignTo.join(',')}`;
      }

      const res = await axios_base_api.get(finalUrl);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      return { data, totalRecords };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch task list',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch task list');
    }
  }
);

// Fetch subtask list
export const fetchSubTaskListAsync = createAsyncThunk<
  { data: ITaskListItem[]; totalRecords: number },
  { parent_uuid: string }
>(
  'taskList/fetchSubTaskListAsync',
  async ({ parent_uuid }, thunkAPI) => {
    try {
      const res = await axios_base_api.get(`/api/v1/task/get-subtask-list?parent_uuid=${parent_uuid}`);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      return { data, totalRecords };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch subtask list',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch subtask list');
    }
  }
);

// Fetch single task
export const fetchSingleTaskListAsync = createAsyncThunk<
  ITaskListItem,
  { task_uuid: string; type: string }
>(
  'taskList/fetchSingleTaskListAsync',
  async ({ task_uuid, type }, thunkAPI) => {
    try {
      const res = await axios_base_api.get(`/api/v1/task/get-task?task_uuid=${task_uuid}&type=${type}`);
      const backendTask = res.data.data;
      const data: ITaskListItem = mapBackendTaskToFrontend(backendTask);

      return data;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch task',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch task');
    }
  }
);

// Fetch project task list
export const fetchProjectTaskListAsync = createAsyncThunk<
  { data: ITaskListItem[]; totalRecords: number },
  { project_uuid: string }
>(
  'taskList/fetchProjectTaskListAsync',
  async ({ project_uuid }, thunkAPI) => {
    try {
      const res = await axios_base_api.get(`/api/v1/task/get-task-list?project_uuid=${project_uuid}`);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      return { data, totalRecords };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch project tasks',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch project tasks');
    }
  }
);

// Upsert task
export const upsertTaskListItemAsync = createAsyncThunk<
  ITaskListItem,
  { task: ITaskListItem; onSuccess?: () => void }
>(
  'taskList/upsertTaskListItemAsync',
  async ({ task, onSuccess }, thunkAPI) => {
    try {
      const backendPayload = mapFrontendTaskToBackend(task);
      const res = await axios_base_api.post('/api/v1/task/upsert-task', backendPayload);
      const updatedTask = mapBackendTaskToFrontend(res.data.data);

      thunkAPI.dispatch(
        showMessage({
          type: 'success',
          message: 'Task saved successfully',
          displayAs: 'snackbar',
        })
      );

      if (onSuccess) onSuccess();
      return updatedTask;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to save task',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to save task');
    }
  }
);

// Upsert subtask
export const upsertSubTaskListItemAsync = createAsyncThunk<
  ITaskListItem,
  { task: ITaskListItem; onSuccess?: () => void }
>(
  'taskList/upsertSubTaskListItemAsync',
  async ({ task, onSuccess }, thunkAPI) => {
    try {
      const backendPayload = mapFrontendTaskToBackend(task);
      const res = await axios_base_api.post('/api/v1/task/upsert-subtask', backendPayload);
      const updatedTask = mapBackendTaskToFrontend(res.data.data);

      thunkAPI.dispatch(
        showMessage({
          type: 'success',
          message: 'Subtask saved successfully',
          displayAs: 'snackbar',
        })
      );

      if (onSuccess) onSuccess();
      return updatedTask;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to save subtask',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to save subtask');
    }
  }
);

// Delete subtask
export const deleteSubTaskListItemAsync = createAsyncThunk<
  string,
  { task_uuid: string; onSuccess?: () => void; onError?: () => void }
>(
  'taskList/deleteSubTaskListItemAsync',
  async ({ task_uuid, onSuccess, onError }, thunkAPI) => {
    try {
      await axios_base_api.delete(`/api/v1/task/delete-task/${task_uuid}`);

      thunkAPI.dispatch(
        showMessage({
          type: 'success',
          message: 'Subtask deleted successfully',
          displayAs: 'snackbar',
        })
      );

      if (onSuccess) onSuccess();
      return task_uuid;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to delete subtask',
          displayAs: 'snackbar',
        })
      );
      if (onError) onError();
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to delete subtask');
    }
  }
);

// Fetch task list detail
export const fetchtasklistdetailAsync = createAsyncThunk<
  { data: ITaskListItem[]; totalRecords: number },
  {
    pageNumber: number;
    rowsInPerPage: number;
    limit: number;
    date: IDataTableV2DateState['dates'];
    searchValue: IDatatableV2AdvancedSearchFilter;
    billing_company_uuid: string;
    searchState: { [key: string]: any };
    assignTo?: string[];
  }
>(
  'taskList/fetchtasklistdetailAsync',
  async (
    { pageNumber, rowsInPerPage, limit, date, searchValue, billing_company_uuid, searchState, assignTo },
    thunkAPI
  ) => {
    try {
      const { status, ...restSearchState } = searchState || {};
      const allFilters: any[] = [];

      if (status && status.length > 0) {
        allFilters.push({
          column: ['status'],
          operator: 'IN',
          value: status,
          logicalOperator: 'AND',
        });
      }

      if (searchValue && searchValue.length > 0) {
        allFilters.push(...searchValue);
      }

      for (const [key, value] of Object.entries(restSearchState)) {
        if (value !== '' && value !== null) {
          let filterObj = {
            column: [key],
            operator: 'CONTAINS',
            value,
            logicalOperator: 'AND',
          };
          if (key === 'transaction_date') {
            filterObj.value = value + '-';
          }
          allFilters.push(filterObj);
        }
      }

      let finalUrl = `/api/v1/task/get-task-list-details?pageNo=${pageNumber}&pageLimit=${limit}&itemPerPage=${rowsInPerPage}&from_date=${date.fromDate}&to_date=${date.toDate}`;
      
      if (allFilters.length > 0) {
        const encoded = encodeURIComponent(JSON.stringify(allFilters, null, 2));
        finalUrl += `&advanceFilter=${encoded}`;
      }
      
      if (assignTo && assignTo.length > 0) {
        finalUrl += `&assignee_uuid=${assignTo.join(',')}`;
      }

      const res = await axios_base_api.get(finalUrl);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      return { data, totalRecords };
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch task list details',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch task list details');
    }
  }
);

// Upsert task with AI
export const upsertTaskWithAiAsync = createAsyncThunk<
  ITaskListItem,
  { task: ITaskListItem; aiPrompt: string; onSuccess?: () => void }
>(
  'taskList/upsertTaskWithAiAsync',
  async ({ task, aiPrompt, onSuccess }, thunkAPI) => {
    try {
      const backendPayload = {
        ...mapFrontendTaskToBackend(task),
        ai_prompt: aiPrompt,
      };
      
      const res = await axios_base_api.post('/api/v1/task/upsert-task-with-ai', backendPayload);
      const updatedTask = mapBackendTaskToFrontend(res.data.data);

      thunkAPI.dispatch(
        showMessage({
          type: 'success',
          message: 'Task created with AI successfully',
          displayAs: 'snackbar',
        })
      );

      if (onSuccess) onSuccess();
      return updatedTask;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to create task with AI',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to create task with AI');
    }
  }
);

// ========== SYNCHRONOUS ACTIONS (will be exported from slice) ==========
// These will be defined in the reducer slice:
// - clearTaskListItem
// - clearSubTaskListItem
// - clearTaskListState
// - clearSingleTaskListItem
