import { produce } from 'immer';

import {
    CLEAR_COMMENT_LIST,
    CommentActions,
    FETCH_COMMENT_LIST_FAILED,
    FETCH_COMMENT_LIST_PROGRESS,
    FETCH_COMMENT_LIST_SUCCESS,
    defaultCommentState,
} from '../comments';
import { IStoreState } from 'src/redux/store.types';
import { ILoadState } from 'src/redux/store.enums';
import { IComment } from './comments.types';

export const commentsReducer = (
    state: IStoreState['comments'] = defaultCommentState,
    action: CommentActions
) => {
    switch (action.type) {
        // ----------------------------------  Comment List----------------------------------
        case FETCH_COMMENT_LIST_PROGRESS: {
            const newState = produce(state, (draftState) => {
                draftState.allComments.loading = ILoadState.pending;
                draftState.allComments.data = [];
            });
            return newState;
        }
        case FETCH_COMMENT_LIST_SUCCESS: {
            const payload = action.payload as { data: IComment[]; count: number };
            const newState = produce(state, (draftState) => {
                draftState.allComments.loading = ILoadState.succeeded;
                draftState.allComments.data = payload.data;
                draftState.allComments.totalRecords = payload.count;
            });
            return newState;
        }
        case FETCH_COMMENT_LIST_FAILED: {
            const payload = action.payload as { errorMessage: string };
            const newState = produce(state, (draftState) => {
                draftState.allComments.loading = ILoadState.failed;
                draftState.allComments.error = payload.errorMessage;
            });
            return newState;
        }
        case CLEAR_COMMENT_LIST: {
            const newState = produce(state, (draftState) => {
                draftState.allComments.loading = ILoadState.pending;
                draftState.allComments.data = [];
                draftState.allComments.error = null;
            });
            return newState;
        }

        // ---------------------------------- Default ----------------------------------
        default: {
            return state;
        }
    }
};
