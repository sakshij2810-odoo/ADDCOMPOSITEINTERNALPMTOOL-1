import { ILoadState } from 'src/redux/store.enums';
import { IComment, ICommentState } from './comments.types';

export const defaultComment: IComment = {
    comment_t_uuid: null,
    record_uuid: '',
    table_name: 'Enquiry',
    comment_remark: '',
    created_by_name: '',
    created_by_uuid: null,
    modified_by_name: null,
    modified_by_uuid: null,
    status: 'ACTIVE',
};

export const defaultCommentState: ICommentState = {
    allComments: {
        loading: ILoadState.pending,
        data: [],
        totalRecords: 0,
        error: null,
    },
    singleComment: {
        loading: ILoadState.pending,
        data: defaultComment,
        error: null,
    },
};
