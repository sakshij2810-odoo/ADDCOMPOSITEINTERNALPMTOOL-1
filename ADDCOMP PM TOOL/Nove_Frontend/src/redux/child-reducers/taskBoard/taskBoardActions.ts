import { AnyAction } from "redux";
import { ThunkAction } from "redux-thunk";
import { action } from "typesafe-actions";
import axios_base_api from 'src/utils/axios-base-api';
import { IStoreState } from "src/redux/store.state";
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { ITaskBaord, ITaskBoardItem } from "./taskBoard.types";

export const FETCH_TASKBOARD_PROGRESS = "FETCH_TASKBOARD_PROGRESS";
export const FETCH_TASKBOARD_SUCCESS = "FETCH_TASKBOARD_SUCCESS";
export const FETCH_TASKBOARD_FAILED = "FETCH_TASKBOARD_FAILED";

export const fetchTaskboardProgress = () => action(FETCH_TASKBOARD_PROGRESS);
export const fetchTaskboardSuccess = (data: ITaskBaord) =>
  action(FETCH_TASKBOARD_SUCCESS, { data });
export const fetchTaskboardFailed = () => action(FETCH_TASKBOARD_FAILED);

export const fetchTaskbaordAsync =
  (
    {
      status,
      columns,
      value,
      fromDate,
      toDate,
      projectName,
    }: {
      status: string;
      columns: string[];
      value: string;
      fromDate?: string;
      toDate?: string;
      projectName?: string;
    },
    billing_company_uuid: string,
    taskId?: string,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchTaskboardProgress());
      let searchQuery = "";
      if (status !== "-1") {
        searchQuery += `&status=${status}`;
      }

      if (value.length > 0) {
        searchQuery += `&columns=${columns}&value=${value}`;
      }
      if (projectName && projectName.length > 0) {
        searchQuery += `&columns=type_name&value=${projectName}`;
      }
      if (billing_company_uuid) {
        searchQuery += `&billing_company_uuid=${billing_company_uuid}`;
      }
      if (taskId) {
        searchQuery += `&project_uuid=${taskId}`;
      }

      const res = await axios_base_api.get(
        `/task/get-task?from_date=${fromDate}&to_date=${toDate}${searchQuery}`,
      );
      const data: ITaskBaord = res.data.data;
      dispatch(fetchTaskboardSuccess(data));
    } catch (err: any) {
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const UPSERT_TASKBOARD_SUCCESS = "UPSERT_TASKBOARD_SUCCESS";
export const upsertTaskboardSuccess = (
  data: ITaskBoardItem,
  mode: "update" | "new" | "delete",
  status?: ITaskBoardItem["status"],
) => action(UPSERT_TASKBOARD_SUCCESS, { data, mode, status });

export const upsertTaskBoardAsync =
  (
    taskBoardItem: ITaskBoardItem,
    mode: "update" | "new" | "delete",
    onCallback: (isSuccess: boolean) => void,
    status?: ITaskBoardItem["status"],
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      const { id, create_ts, insert_ts, ...payload } = taskBoardItem;

      console.log("payload....", payload);

      const response = await axios_base_api.post("/task/upsert-task", payload);
      dispatch(upsertTaskboardSuccess(response.data.data, mode, status));
      onCallback(true);
    } catch (err: any) {
      onCallback(false);
      dispatch(
        showMessage({
          type: "error",
          message: err?.response?.data?.message,
          displayAs: "snackbar",
        }),
      );
    }
  };

export const editTaskbaordAync =
  (
    task: ITaskBoardItem,
    key: "TODO" | "PROGRESS" | "HOLD" | "COMPLETED",
    onCallback: (isSuccess: boolean) => void,
  ): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    const taskBoard = getState().taskBoard.data;
    try {
      const tasks = [...taskBoard[key as "TODO"]];
      const index = tasks.findIndex((x) => x.id === task.id);
      if (index > -1) {
        tasks[index] = task;
        const finalTaskBaord = { ...taskBoard, [key]: tasks };
        dispatch(fetchTaskboardSuccess(finalTaskBaord));
        dispatch(upsertTaskBoardAsync(task, "update", onCallback));
      } else {
        onCallback(false);
      }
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

export const getTaskCount = async (billing_company_uuid: string) => {
  let url = `/task/get-task-count?`;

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
