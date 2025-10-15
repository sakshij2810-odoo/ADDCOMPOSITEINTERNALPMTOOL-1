import { ILoadState } from 'src/redux/store.enums';
import { ITaskBoardState } from './taskBoard.types';

export const initialTaskBoardState: ITaskBoardState = {
  data: {
    assigned_to_id: 0,
    TODO: [],
    PROGRESS: [],
    HOLD: [],
    COMPLETED: [],
    ARCHIVE: [],
    priority: null,
    status: 'ACTIVE',
  },
  loading: ILoadState.pending,
};
