import { Dispatch } from "redux";
import axios_base_api, { server_base_endpoints } from "src/utils/axios-base-api";
import { IDailyTask, ITask, DailyTaskStatus } from "./tasks.types";
import { ILoadState } from "src/redux/store.enums";

export const FETCH_DAILY_TASKS_REQUEST = "tasks/FETCH_DAILY_TASKS_REQUEST";
export const FETCH_DAILY_TASKS_SUCCESS = "tasks/FETCH_DAILY_TASKS_SUCCESS";
export const FETCH_DAILY_TASKS_FAILURE = "tasks/FETCH_DAILY_TASKS_FAILURE";

export const FETCH_DAILY_TASK_BY_ID_REQUEST = "tasks/FETCH_DAILY_TASK_BY_ID_REQUEST";
export const FETCH_DAILY_TASK_BY_ID_SUCCESS = "tasks/FETCH_DAILY_TASK_BY_ID_SUCCESS";
export const FETCH_DAILY_TASK_BY_ID_FAILURE = "tasks/FETCH_DAILY_TASK_BY_ID_FAILURE";

export const CREATE_DAILY_TASK_REQUEST = "tasks/CREATE_DAILY_TASK_REQUEST";
export const CREATE_DAILY_TASK_SUCCESS = "tasks/CREATE_DAILY_TASK_SUCCESS";
export const CREATE_DAILY_TASK_FAILURE = "tasks/CREATE_DAILY_TASK_FAILURE";

export const UPDATE_DAILY_TASK_REQUEST = "tasks/UPDATE_DAILY_TASK_REQUEST";
export const UPDATE_DAILY_TASK_SUCCESS = "tasks/UPDATE_DAILY_TASK_SUCCESS";
export const UPDATE_DAILY_TASK_FAILURE = "tasks/UPDATE_DAILY_TASK_FAILURE";

export const DELETE_DAILY_TASK_REQUEST = "tasks/DELETE_DAILY_TASK_REQUEST";
export const DELETE_DAILY_TASK_SUCCESS = "tasks/DELETE_DAILY_TASK_SUCCESS";
export const DELETE_DAILY_TASK_FAILURE = "tasks/DELETE_DAILY_TASK_FAILURE";

export const START_DAILY_TASK_REQUEST = "tasks/START_DAILY_TASK_REQUEST";
export const START_DAILY_TASK_SUCCESS = "tasks/START_DAILY_TASK_SUCCESS";
export const START_DAILY_TASK_FAILURE = "tasks/START_DAILY_TASK_FAILURE";

export const COMPLETE_DAILY_TASK_REQUEST = "tasks/COMPLETE_DAILY_TASK_REQUEST";
export const COMPLETE_DAILY_TASK_SUCCESS = "tasks/COMPLETE_DAILY_TASK_SUCCESS";
export const COMPLETE_DAILY_TASK_FAILURE = "tasks/COMPLETE_DAILY_TASK_FAILURE";

export const FETCH_TASKS_REQUEST = "tasks/FETCH_TASKS_REQUEST";
export const FETCH_TASKS_SUCCESS = "tasks/FETCH_TASKS_SUCCESS";
export const FETCH_TASKS_FAILURE = "tasks/FETCH_TASKS_FAILURE";

export const CLEAR_SELECTED_DAILY_TASK = "tasks/CLEAR_SELECTED_DAILY_TASK";
export const CLEAR_SELECTED_TASK = "tasks/CLEAR_SELECTED_TASK";

export interface FetchDailyTasksParams {
  page?: number;
  limit?: number;
  date?: string;
  status?: DailyTaskStatus;
  projectId?: string;
}

export const fetchDailyTasks = (params: FetchDailyTasksParams) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: FETCH_DAILY_TASKS_REQUEST });

    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());
    if (params.date) queryParams.append("date", params.date);
    if (params.status) queryParams.append("status", params.status);
    if (params.projectId) queryParams.append("projectId", params.projectId);

    const response = await axios_base_api.get(`${server_base_endpoints.BASE_URL}/task/daily-tasks?${queryParams.toString()}`);

    if (response.data.success) {
      dispatch({
        type: FETCH_DAILY_TASKS_SUCCESS,
        payload: {
          dailyTasks: response.data.data.dailyTasks,
          total: response.data.data.pagination.total,
        },
      });
    } else {
      throw new Error(response.data.error?.message || "Failed to fetch daily tasks");
    }
  } catch (error: any) {
    dispatch({
      type: FETCH_DAILY_TASKS_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to fetch daily tasks",
    });
  }
};

export const fetchDailyTaskById = (id: string) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: FETCH_DAILY_TASK_BY_ID_REQUEST });

    const response = await axios_base_api.get(`${server_base_endpoints.BASE_URL}/task/daily-tasks/${id}`);

    if (response.data.success) {
      dispatch({
        type: FETCH_DAILY_TASK_BY_ID_SUCCESS,
        payload: response.data.data.dailyTask,
      });
    } else {
      throw new Error(response.data.error?.message || "Failed to fetch daily task");
    }
  } catch (error: any) {
    dispatch({
      type: FETCH_DAILY_TASK_BY_ID_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to fetch daily task",
    });
  }
};

export const createDailyTask = (dailyTaskData: Partial<IDailyTask>, onSuccess?: () => void) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: CREATE_DAILY_TASK_REQUEST });

    const response = await axios_base_api.post(`${server_base_endpoints.BASE_URL}/task/daily-tasks`, dailyTaskData);

    if (response.data.success) {
      dispatch({
        type: CREATE_DAILY_TASK_SUCCESS,
        payload: response.data.data.dailyTask,
      });
      if (onSuccess) onSuccess();
    } else {
      throw new Error(response.data.error?.message || "Failed to create daily task");
    }
  } catch (error: any) {
    dispatch({
      type: CREATE_DAILY_TASK_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to create daily task",
    });
  }
};

export const updateDailyTask = (id: string, updateData: Partial<IDailyTask>, onSuccess?: () => void) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: UPDATE_DAILY_TASK_REQUEST });

    const response = await axios_base_api.put(`${server_base_endpoints.BASE_URL}/task/daily-tasks/${id}`, updateData);

    if (response.data.success) {
      dispatch({
        type: UPDATE_DAILY_TASK_SUCCESS,
        payload: response.data.data.dailyTask,
      });
      if (onSuccess) onSuccess();
    } else {
      throw new Error(response.data.error?.message || "Failed to update daily task");
    }
  } catch (error: any) {
    dispatch({
      type: UPDATE_DAILY_TASK_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to update daily task",
    });
  }
};

export const deleteDailyTask = (id: string, onSuccess?: () => void) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: DELETE_DAILY_TASK_REQUEST });

    const response = await axios_base_api.delete(`${server_base_endpoints.BASE_URL}/task/daily-tasks/${id}`);

    if (response.data.success) {
      dispatch({
        type: DELETE_DAILY_TASK_SUCCESS,
        payload: id,
      });
      if (onSuccess) onSuccess();
    } else {
      throw new Error(response.data.error?.message || "Failed to delete daily task");
    }
  } catch (error: any) {
    dispatch({
      type: DELETE_DAILY_TASK_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to delete daily task",
    });
  }
};

export const startDailyTask = (id: string, onSuccess?: () => void) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: START_DAILY_TASK_REQUEST });

    const response = await axios_base_api.post(`${server_base_endpoints.BASE_URL}/task/daily-tasks/${id}/start`);

    if (response.data.success) {
      dispatch({
        type: START_DAILY_TASK_SUCCESS,
        payload: id,
      });
      if (onSuccess) onSuccess();
    } else {
      throw new Error(response.data.error?.message || "Failed to start daily task");
    }
  } catch (error: any) {
    dispatch({
      type: START_DAILY_TASK_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to start daily task",
    });
  }
};

export const completeDailyTask = (id: string, timeSpentMinutes?: number, notes?: string, onSuccess?: () => void) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: COMPLETE_DAILY_TASK_REQUEST });

    const response = await axios_base_api.post(`${server_base_endpoints.BASE_URL}/task/daily-tasks/${id}/complete`, {
      timeSpentMinutes,
      notes,
    });

    if (response.data.success) {
      dispatch({
        type: COMPLETE_DAILY_TASK_SUCCESS,
        payload: id,
      });
      if (onSuccess) onSuccess();
    } else {
      throw new Error(response.data.error?.message || "Failed to complete daily task");
    }
  } catch (error: any) {
    dispatch({
      type: COMPLETE_DAILY_TASK_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to complete daily task",
    });
  }
};

export const fetchTasks = (params?: { page?: number; limit?: number; projectId?: string }) => async (dispatch: Dispatch) => {
  try {
    dispatch({ type: FETCH_TASKS_REQUEST });

    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append("page", params.page.toString());
    if (params?.limit) queryParams.append("limit", params.limit.toString());
    if (params?.projectId) queryParams.append("projectId", params.projectId);

    const response = await axios_base_api.get(`${server_base_endpoints.BASE_URL}/task/tasks?${queryParams.toString()}`);

    if (response.data.success) {
      dispatch({
        type: FETCH_TASKS_SUCCESS,
        payload: {
          tasks: response.data.data.tasks,
          total: response.data.data.pagination.total,
        },
      });
    } else {
      throw new Error(response.data.error?.message || "Failed to fetch tasks");
    }
  } catch (error: any) {
    dispatch({
      type: FETCH_TASKS_FAILURE,
      payload: error.response?.data?.error?.message || error.message || "Failed to fetch tasks",
    });
  }
};

export const clearSelectedDailyTask = () => ({
  type: CLEAR_SELECTED_DAILY_TASK,
});

export const clearSelectedTask = () => ({
  type: CLEAR_SELECTED_TASK,
});
