import { ILoadState } from 'src/redux/store.enums';

export interface ITaskCalenderState {
  list: ITaskCalender[];
  loading: ILoadState;
}

export interface ITaskCalender {
  task_uuid: number;
  title: string;
  start: any;
  end: any;
}
