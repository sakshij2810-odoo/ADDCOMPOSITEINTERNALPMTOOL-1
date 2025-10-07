import { action } from "typesafe-actions";
import { ThunkAction } from "redux-thunk";
import { IStoreState } from "src/redux/store.state";
import { AnyAction } from "redux";
import axios_base_api from 'src/utils/axios-base-api';
import {
  saveLoaderCompleted,
  saveLoaderProgress,
  showMessage,
} from 'src/redux/child-reducers/messages/messages.actions';
import { IQueryParams } from "src/redux/child-reducers/common/common.types";
import { getSearchQueryParams as getSearchQuery } from 'src/redux/store.utils';
import { uploadFile } from 'src/mui-components/FileUpload/utils/uploadFile';
import { ITaskListItem, ITaskListState, IAssignee } from "./taskList.types";
import { omit } from "lodash";
import { IProject } from "../projects/project.types";
import { IDatatableV2AdvancedSearchFilter } from "../../components/TableV2/preDefinedPlugins/SearchFilter/SearchFilter.types";
import { generateAdvanceFilterQuery } from "../../hooks/useAdvanceFilterQuery";
import { IFileUpload } from "../../components/FileUpload/FileUpload.type";
import { getUniqueId } from "src/helpers";
import { IDataTableV2DateState } from "../../components/TableV2/preDefinedPlugins/DataTableV2Date/DataTableV2Date.types";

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
      type: "LOCAL",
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
    assignee: backendTask.assignee || (backendTask.assigned_to_uuid ? [{
      assignee_uuid: backendTask.assigned_to_uuid,
      assignee_name: backendTask.assigned_to_name || 'Unknown',
      assignee_email: backendTask.assigned_to_email || ''
    }] : []),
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
    rowId: backendTask.task_module_wise_uuid || backendTask.task_uuid || backendTask.rowId
  };
};

export const FETCH_TASK_LIST_PROGRESS = "FETCH_TASK_LIST_PROGRESS";
export const FETCH_TASK_LIST_SUCCESS = "FETCH_TASK_LIST_SUCCESS";
export const FETCH_TASK_LIST_FAILED = "FETCH_TASK_LIST_FAILED";

export const fetchTaskListProgress = () => action(FETCH_TASK_LIST_PROGRESS);
export const fetchTaskListSuccess = (
  data: ITaskListState["list"],
  totalRecords: number,
) => action(FETCH_TASK_LIST_SUCCESS, { data, totalRecords });
export const fetchTaskListFailed = () => action(FETCH_TASK_LIST_FAILED);

export const fetchTaskListAsync =
  (
    queryParams: IQueryParams,
    billing_company_uuid: string,
    projectName?: string,
    assignTo?: string[],
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchTaskListProgress());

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

      dispatch(fetchTaskListSuccess(data, totalRecords));
    } catch (err: any) {
      dispatch(fetchTaskListFailed());
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };
export const fetchTaskListNewAsync =
  (
    pageNumber: number,
    rowsInPerPage: number,
    limit: number,
    date: IDataTableV2DateState["dates"],
    searchValue: IDatatableV2AdvancedSearchFilter,
    billing_company_uuid: string,
    searchState: { [key: string]: any },
    assignTo?: string[],
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchTaskListProgress());
      const { status, ...restSearchState } = searchState || {};
      const allFilters: any[] = [];

      if (status && status.length > 0) {
        allFilters.push({
          column: ["status"],
          operator: "IN",
          value: status,
          logicalOperator: "AND",
        });
      }
      // searchValue may already be an array of filter objects
      if (searchValue && searchValue.length > 0) {
        allFilters.push(...searchValue);
      }
      for (const [key, value] of Object.entries(restSearchState)) {
        if (value !== "" && value !== null) {
          let filterObj = {
            column: [key],
            operator: "CONTAINS",
            value,
            logicalOperator: "AND",
          };
          if (key === "transaction_date") {
            filterObj.value = value + "-";
          }
          allFilters.push(filterObj);
        }
      }
      let finalUrl = `/api/v1/task/get-task-list?pageNo=${pageNumber}&pageLimit=${limit}&itemPerPage=${rowsInPerPage}&from_date=${date.fromDate}&to_date=${date.toDate}`;
      if (allFilters.length > 0) {
        const encoded = encodeURIComponent(JSON.stringify(allFilters, null, 2));
        finalUrl += `&advanceFilter=${encoded}`;
      }
      // if (projectName && projectName.length > 0) {
      //   finalUrl += `&project_uuid=${projectName}`;
      // }
      if (assignTo && assignTo.length > 0) {
        finalUrl += `&assignee_uuid=${assignTo.join(",")}`;
      }
      const res = await axios_base_api.get(finalUrl);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      dispatch(fetchTaskListSuccess(data, totalRecords));
    } catch (err: any) {
      dispatch(fetchTaskListFailed());
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const FETCH_SUB_TASK_LIST_PROGRESS = "FETCH_SUB_TASK_LIST_PROGRESS";
export const FETCH_SUB_TASK_LIST_SUCCESS = "FETCH_SUB_TASK_LIST_SUCCESS";
export const FETCH_SUB_TASK_LIST_FAILED = "FETCH_SUB_TASK_LIST_FAILED";

export const fetchSubTaskListProgress = () =>
  action(FETCH_SUB_TASK_LIST_PROGRESS);
export const fetchSubTaskListSuccess = (
  data: ITaskListState["list"],
  totalRecords: number,
) => action(FETCH_SUB_TASK_LIST_SUCCESS, { data, totalRecords });
export const fetchSubTaskListFailed = () => action(FETCH_SUB_TASK_LIST_FAILED);

export const fetchSubTaskListAsync =
  (parentUuid: string): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchSubTaskListProgress());

      const searchQuery = `&pageNo=1&itemPerPage=1000`;

      let url = `/api/v1/task/get-task-list?parent_uuid=${parentUuid}${searchQuery}`;

      const res = await axios_base_api.get(url);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      dispatch(fetchSubTaskListSuccess(data, totalRecords));
    } catch (err: any) {
      dispatch(fetchSubTaskListFailed());
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const FETCH_SINGLE_TASK_PROGRESS = "FETCH_SINGLE_TASK_PROGRESS";
export const FETCH_SINGLE_TASK_SUCCESS = "FETCH_SINGLE_TASK_SUCCESS";
export const FETCH_SINGLE_TASK_FAILED = "FETCH_SINGLE_TASK_FAILED";

export const fetchSingleTaskListProgress = () =>
  action(FETCH_SINGLE_TASK_PROGRESS);
export const fetchSingleTaskListSuccess = (data: ITaskListItem) =>
  action(FETCH_SINGLE_TASK_SUCCESS, { data });
export const fetchSingleTaskListFailed = () => action(FETCH_SINGLE_TASK_FAILED);

export const fetchSingleTaskListAsync =
  (
    taskUuid: string,
    type: "task" | "subtask",
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchSingleTaskListProgress());

      let url = `/api/v1/task/get-task-list?task_uuid=${taskUuid}`;
      const res = await axios_base_api.get(url);
      const rawData = res.data.data;
      if (rawData && rawData.length > 0) {
        const mappedTask = mapBackendTaskToFrontend(rawData[0]);
        dispatch(fetchSingleTaskListSuccess(mappedTask));
      } else {
        dispatch(fetchSingleTaskListFailed());
      }
    } catch (err: any) {
      dispatch(fetchSingleTaskListFailed());
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const FETCH_PROJECT_TASK_LIST_PROGRESS =
  "FETCH_PROJECT_TASK_LIST_PROGRESS";
export const FETCH_PROJECT_TASK_LIST_SUCCESS =
  "FETCH_PROJECT_TASK_LIST_SUCCESS";
export const FETCH_PROJECT_TASK_LIST_FAILED = "FETCH_PROJECT_TASK_LIST_FAILED";

export const fetchProjectTaskListProgress = () =>
  action(FETCH_PROJECT_TASK_LIST_PROGRESS);
export const fetchProjectTaskListSuccess = (
  data: ITaskListState["list"],
  totalRecords: number,
) => action(FETCH_PROJECT_TASK_LIST_SUCCESS, { data, totalRecords });
export const fetchProjectTaskListFailed = () =>
  action(FETCH_PROJECT_TASK_LIST_FAILED);

export const fetchProjectTaskListAsync =
  (
    queryParams: IQueryParams,
    billing_company_uuid: string,
    taskId: string,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchProjectTaskListProgress());

      const searchQuery = getSearchQuery(queryParams);

      let url = `/api/v1/task/get-task-list${searchQuery}`;
      if (billing_company_uuid) {
        url += `&billing_company_uuid=${billing_company_uuid}`;
      }
      if (taskId) {
        url += `&project_uuid=${taskId}`;
      }
      const res = await axios_base_api.get(url);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);
      const totalRecords = res.data.totalRecords;

      dispatch(fetchProjectTaskListSuccess(data, totalRecords));
    } catch (err: any) {
      dispatch(fetchProjectTaskListFailed());
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const UPSERT_PROJECT_TASK_SUCCESS = "UPSERT_PROJECT_TASK_SUCCESS";

export const upsertProjectTaskSuccess = (data: ITaskListItem) =>
  action(UPSERT_PROJECT_TASK_SUCCESS, data);

export const upsertTaskListItemAsync =
  (
    data: ITaskListItem,
    onCallback: (isSuccess: boolean, TaskListItem?: ITaskListItem) => void,
    deleteTask?: boolean,
    // file?: any | null,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      const keysToOmit =
        data.status === "COMPLETED"
          ? ["create_ts", "insert_ts", "rowId"]
          : ["create_ts", "insert_ts", "rowId", "time_taken"];

      const asPayload = {
        title: data.type_name?.split(" ").join("_"),
      };

      const path = data.upload_file;

      const rest = omit({ ...data, upload_file: path }, keysToOmit);
      const res = await axios_base_api.post("/api/v1/task/upsert-task", rest);
      let message = deleteTask
        ? "Task deleted successfully!"
        : "Task saved successfully!";
      onCallback(true, res.data.data);
      dispatch(upsertProjectTaskSuccess(res.data.data));
      dispatch(
        showMessage({
          type: "success",
          displayAs: "snackbar",
          message: message,
        }),
      );
    } catch (err: any) {
      onCallback(true);
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    } finally {
      dispatch(saveLoaderCompleted());
    }
  };
export const UPSERT_PROJECT_SUB_TASK_SUCCESS =
  "UPSERT_PROJECT_SUB_TASK_SUCCESS";

export const upsertProjectSubTaskSuccess = (data: ITaskListItem) =>
  action(UPSERT_PROJECT_SUB_TASK_SUCCESS, data);

export const upsertSubTaskListItemAsync =
  (
    data: ITaskListItem,
    onCallback: (isSuccess: boolean, TaskListItem?: ITaskListItem) => void,
    // file?: any | null,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      const keysToOmit =
        data.status === "COMPLETED"
          ? ["create_ts", "insert_ts", "rowId"]
          : ["create_ts", "insert_ts", "rowId", "time_taken"];

      const asPayload = {
        title: data.type_name?.split(" ").join("_"),
      };

      const path = data.upload_file;

      const rest = omit({ ...data, upload_file: path }, keysToOmit);
      const res = await axios_base_api.post("/api/v1/task/upsert-task", rest);
      let message = "Task saved successfully!";
      onCallback(true, res.data.data);
      dispatch(upsertProjectSubTaskSuccess(res.data.data));
      dispatch(
        showMessage({
          type: "success",
          displayAs: "snackbar",
          message: message,
        }),
      );
    } catch (err: any) {
      onCallback(false);
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const fetchtasklistdetailAsync =
  (
    date: IDataTableV2DateState["dates"],
    searchValue: IDatatableV2AdvancedSearchFilter,
    searchState: { [key: string]: any },
    billing_company_uuid: string,
    assignTo: string[] | undefined,
    onCallback: (data: ITaskListItem[]) => void,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch) => {
    try {
      dispatch(saveLoaderProgress());

      const { status, ...restSearchState } = searchState || {};
      const allFilters: any[] = [];

      // ✅ Handle status filter
      if (status && status.length > 0) {
        allFilters.push({
          column: ["status"],
          operator: "IN",
          value: status,
          logicalOperator: "AND",
        });
      }

      // ✅ Add advanced filters
      if (searchValue && searchValue.length > 0) {
        allFilters.push(...searchValue);
      }

      // ✅ Handle other searchState fields
      for (const [key, value] of Object.entries(restSearchState)) {
        if (value !== "" && value !== null) {
          let filterObj = {
            column: [key],
            operator: "CONTAINS",
            value,
            logicalOperator: "AND",
          };
          if (key === "transaction_date") {
            filterObj.value = value + "-";
          }
          allFilters.push(filterObj);
        }
      }

      // ✅ Build URL for export (large dataset)
      let finalUrl = `/api/v1/task/get-task-list?pageNo=1&itemPerPage=100000&from_date=${date.fromDate}&to_date=${date.toDate}`;

      if (allFilters.length > 0) {
        const encoded = encodeURIComponent(JSON.stringify(allFilters, null, 2));
        finalUrl += `&advanceFilter=${encoded}`;
      }

      if (billing_company_uuid) {
        finalUrl += `&billing_company_uuid=${billing_company_uuid}`;
      }

      if (assignTo && assignTo.length > 0) {
        finalUrl += `&assignee_uuid=${assignTo.join(",")}`;
      }

      // ✅ Fetch tasks
      const res = await axios_base_api.get(finalUrl);
      const rawData: any[] = res.data.data;
      const data: ITaskListItem[] = rawData.map(mapBackendTaskToFrontend);

      onCallback(data);
    } catch (err: any) {
      onCallback([]);
      dispatch(
        showMessage({
          type: "error",
          message:
            err.response?.data?.message || "Failed to fetch task details",
          displayAs: "snackbar",
        }),
      );
    } finally {
      dispatch(saveLoaderCompleted());
    }
  };

export const upsertTaskWithAiAsync =
  (
    title: string,
    project_uuid: string,
    onCallback: (isSuccess: boolean, TaskListItem?: IProject) => void,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      const res = await axios_base_api.get(
        `/api/v1/task/assign-task-with-ai?project_uuid=${project_uuid}&prompt=${title}`,
      );
      let message = "Task saved successfully!";
      onCallback(true, res.data.data);
      dispatch(
        showMessage({
          type: "success",
          displayAs: "snackbar",
          message: message,
        }),
      );
    } catch (err: any) {
      onCallback(false);
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const CLEAR_TASK_LIST_ITEM = "CLEAR_TASK_LIST_ITEM";
export const clearTaskListItem = () => action(CLEAR_TASK_LIST_ITEM);
export const CLEAR_SUB_TASK_LIST_ITEM = "CLEAR_SUB_TASK_LIST_ITEM";
export const clearSubTaskListItem = () => action(CLEAR_SUB_TASK_LIST_ITEM);
export const CLEAR_TASK_LIST_STATE = "CLEAR_TASK_LIST_STATE";
export const clearTaskListState = () => action(CLEAR_TASK_LIST_STATE);
export const CLEAR_SINGLE_TASK_LIST_ITEM = "CLEAR_SINGLE_TASK_LIST_ITEM";
export const clearSingleTaskListItem = () =>
  action(CLEAR_SINGLE_TASK_LIST_ITEM);
