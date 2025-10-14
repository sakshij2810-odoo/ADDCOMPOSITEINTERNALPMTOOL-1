import { ILoadState } from 'src/redux/store.enums';
import { ITaskCalender, ITaskCalenderState } from './tasksCalender.types';

export const initialTaskCalenderState: ITaskCalenderState = {
  list: [],
  loading: ILoadState.pending,
};
