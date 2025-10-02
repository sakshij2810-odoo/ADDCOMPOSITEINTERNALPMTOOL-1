import { Dispatch } from "redux";
import axios_base_api, { server_base_endpoints } from "src/utils/axios-base-api";
import { ITaskListItem, LoadState } from "./taskList.types";
import { omit } from "lodash";

export const FETCH_TASK_LIST_PROGRESS = "FETCH_TASK_LIST_PROGRESS";
export const FETCH_TASK_LIST_SUCCESS = "FETCH_TASK_LIST_SUCCESS";
export const FETCH_TASK_LIST_FAILED = "FETCH_TASK_LIST_FAILED";

export const FETCH_SINGLE_TASK_PROGRESS = "FETCH_SINGLE_TASK_PROGRESS";
export const FETCH_SINGLE_TASK_SUCCESS = "FETCH_SINGLE_TASK_SUCCESS";
export const FETCH_SINGLE_TASK_FAILED = "FETCH_SINGLE_TASK_FAILED";

export const FETCH_SUB_TASK_LIST_PROGRESS = "FETCH_SUB_TASK_LIST_PROGRESS";
export const FETCH_SUB_TASK_LIST_SUCCESS = "FETCH_SUB_TASK_LIST_SUCCESS";
export const FETCH_SUB_TASK_LIST_FAILED = "FETCH_SUB_TASK_LIST_FAILED";

export const UPSERT_TASK_SUCCESS = "UPSERT_TASK_SUCCESS";
export const UPSERT_SUB_TASK_SUCCESS = "UPSERT_SUB_TASK_SUCCESS";

export const CLEAR_SINGLE_TASK_LIST_ITEM = "CLEAR_SINGLE_TASK_LIST_ITEM";
export const CLEAR_TASK_LIST_ITEM = "CLEAR_TASK_LIST_ITEM";
export const CLEAR_SUB_TASK_LIST_ITEM = "CLEAR_SUB_TASK_LIST_ITEM";
export const CLEAR_TASK_LIST_STATE = "CLEAR_TASK_LIST_STATE";

export interface FetchTaskListParams {
  pageNo?: number;
  pageLimit?: number;
  itemPerPage?: number;
  billing_company_uuid?: string;
  project_uuid?: string;
  assignee_uuid?: string[];
  status?: string[];
  from_date?: string;
  to_date?: string;
}

export const fetchTaskList = (params: FetchTaskListParams) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: FETCH_TASK_LIST_PROGRESS });

    const queryParams = new URLSearchParams();
    if (params.pageNo) queryParams.append("pageNo", params.pageNo.toString());
    if (params.pageLimit) queryParams.append("pageLimit", params.pageLimit.toString());
    if (params.itemPerPage) queryParams.append("itemPerPage", params.itemPerPage.toString());
    if (params.billing_company_uuid) queryParams.append("billing_company_uuid", params.billing_company_uuid);
    if (params.project_uuid) queryParams.append("project_uuid", params.project_uuid);
    if (params.from_date) queryParams.append("from_date", params.from_date);
    if (params.to_date) queryParams.append("to_date", params.to_date);
    if (params.assignee_uuid && params.assignee_uuid.length > 0) {
      queryParams.append("assignee_uuid", params.assignee_uuid.join(","));
    }
    if (params.status && params.status.length > 0) {
      queryParams.append("status", params.status.join(","));
    }

    const response = await axios_base_api.get(
      `${server_base_endpoints.BASE_URL}/task/get-task-list?${queryParams.toString()}`
    );

    if (response.data.success) {
      dispatch({
        type: FETCH_TASK_LIST_SUCCESS,
        payload: {
          data: response.data.data || [],
          totalRecords: response.data.totalRecords || 0,
        },
      });
    } else {
      dispatch({ type: FETCH_TASK_LIST_FAILED });
    }
  } catch (error: any) {
    dispatch({ type: FETCH_TASK_LIST_FAILED });
    console.error("fetchTaskList Error:", error);
  }
};

export const fetchSingleTask = (taskUuid: string) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: FETCH_SINGLE_TASK_PROGRESS });

    const response = await axios_base_api.get(
      `${server_base_endpoints.BASE_URL}/task/get-task-list?task_uuid=${taskUuid}`
    );

    if (response.data.success && response.data.data && response.data.data.length > 0) {
      dispatch({
        type: FETCH_SINGLE_TASK_SUCCESS,
        payload: { data: response.data.data[0] },
      });
    } else {
      dispatch({ type: FETCH_SINGLE_TASK_FAILED });
    }
  } catch (error: any) {
    dispatch({ type: FETCH_SINGLE_TASK_FAILED });
    console.error("fetchSingleTask Error:", error);
  }
};

export const fetchSubTaskList = (parentUuid: string) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: FETCH_SUB_TASK_LIST_PROGRESS });

    const response = await axios_base_api.get(
      `${server_base_endpoints.BASE_URL}/task/get-task-list?parent_uuid=${parentUuid}&pageNo=1&itemPerPage=1000`
    );

    if (response.data.success) {
      dispatch({
        type: FETCH_SUB_TASK_LIST_SUCCESS,
        payload: {
          data: response.data.data || [],
          totalRecords: response.data.totalRecords || 0,
        },
      });
    } else {
      dispatch({ type: FETCH_SUB_TASK_LIST_FAILED });
    }
  } catch (error: any) {
    dispatch({ type: FETCH_SUB_TASK_LIST_FAILED });
    console.error("fetchSubTaskList Error:", error);
  }
};

export const upsertTask = (
  data: ITaskListItem,
  onCallback?: (success: boolean, task?: ITaskListItem) => void
) => async (dispatch: Dispatch) => {
  try {
    const keysToOmit = data.status === "COMPLETED" 
      ? ["create_ts", "insert_ts", "rowId"]
      : ["create_ts", "insert_ts", "rowId", "time_taken"];

    const payload = omit(data, keysToOmit);

    const response = await axios_base_api.post(
      `${server_base_endpoints.BASE_URL}/task/upsert-task`,
      payload
    );

    if (response.data.success) {
      dispatch({
        type: UPSERT_TASK_SUCCESS,
        payload: response.data.data,
      });
      onCallback?.(true, response.data.data);
    } else {
      onCallback?.(false);
    }
  } catch (error: any) {
    onCallback?.(false);
    console.error("upsertTask Error:", error);
  }
};

export const upsertSubTask = (
  data: ITaskListItem,
  onCallback?: (success: boolean, task?: ITaskListItem) => void
) => async (dispatch: Dispatch) => {
  try {
    const keysToOmit = data.status === "COMPLETED"
      ? ["create_ts", "insert_ts", "rowId"]
      : ["create_ts", "insert_ts", "rowId", "time_taken"];

    const payload = omit(data, keysToOmit);

    const response = await axios_base_api.post(
      `${server_base_endpoints.BASE_URL}/task/upsert-task`,
      payload
    );

    if (response.data.success) {
      dispatch({
        type: UPSERT_SUB_TASK_SUCCESS,
        payload: response.data.data,
      });
      onCallback?.(true, response.data.data);
    } else {
      onCallback?.(false);
    }
  } catch (error: any) {
    onCallback?.(false);
    console.error("upsertSubTask Error:", error);
  }
};

export const clearSingleTask = () => ({ type: CLEAR_SINGLE_TASK_LIST_ITEM });
export const clearTaskList = () => ({ type: CLEAR_TASK_LIST_ITEM });
export const clearSubTaskList = () => ({ type: CLEAR_SUB_TASK_LIST_ITEM });
export const clearTaskListState = () => ({ type: CLEAR_TASK_LIST_STATE });
