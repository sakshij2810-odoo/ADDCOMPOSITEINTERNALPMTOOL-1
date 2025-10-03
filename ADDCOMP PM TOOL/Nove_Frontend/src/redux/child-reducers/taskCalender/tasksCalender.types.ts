import { ILoadState as LoadState } from "src/redux/store.enums";

export interface ITaskCalenderState {
  list: ITaskCalender[];
  loading: LoadState;
}

export interface ITaskCalender {
  task_uuid: number;
  title: string;
  start: any;
  end: any;
}

export const initialTaskCalenderState: ITaskCalenderState = {
  list: [],
  loading: LoadState.NotLoaded,
};
