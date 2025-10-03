import { action } from "typesafe-actions";
import { ITaskCalender } from "./tasksCalender.types";
import { ThunkAction } from "redux-thunk";
import { IStoreState } from "src/redux/store.state";
import { AnyAction } from "redux";
import axios_base_api from 'src/utils/axios-base-api';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import moment from "moment";

export const FETCH_TASKS_CALENDER_PROGRESS = "FETCH_TASKS_CALENDER_PROGRESS";
export const FETCH_TASKS_CALENDER_SUCCESS = "FETCH_TASKS_CALENDER_SUCCESS";
export const FETCH_TASKS_CALENDER_FAILED = "FETCH_TASKS_CALENDER_FAILED";

export const fetchTasksCalenderProgress = () =>
  action(FETCH_TASKS_CALENDER_PROGRESS);
export const fetchTasksCalenderSuccess = (data: ITaskCalender[]) =>
  action(FETCH_TASKS_CALENDER_SUCCESS, { data });
export const fetchTasksCalenderFailed = () =>
  action(FETCH_TASKS_CALENDER_FAILED);
export const fetchTaskCalenderAysnc =
  (): ThunkAction<void, IStoreState, {}, AnyAction> =>
  async (dispatch, getState) => {
    try {
      dispatch(fetchTasksCalenderProgress());
      const res = await axios_base_api.get("/task/get-task-calender");
      let data: ITaskCalender[] = res.data.data;
      data = data.map((item) => {
        return {
          ...item,
          start: moment(item.start, "YYYY-M-DTHH:mm:ss").toDate(),
          end: moment(item.end, "YYYY-M-DTHH:mm:ss").toDate(),
        };
      });

      dispatch(fetchTasksCalenderSuccess(data));
    } catch (err: any) {
      dispatch(fetchTasksCalenderFailed());
      dispatch(
        showMessage({
          type: "error",
          message: err.response.data.message,
          displayAs: "snackbar",
        })
      );
    }
  };
