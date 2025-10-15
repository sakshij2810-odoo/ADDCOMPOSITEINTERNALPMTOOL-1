import { ILoadState } from 'src/redux/store.enums';

export interface ITaskCalenderState {
  list: ITaskCalender[];
  loading: ILoadState;
}

export interface ITaskCalender {
  task_uuid: string;
  title: string;
  start: string | Date;
  end: string | Date;
}
