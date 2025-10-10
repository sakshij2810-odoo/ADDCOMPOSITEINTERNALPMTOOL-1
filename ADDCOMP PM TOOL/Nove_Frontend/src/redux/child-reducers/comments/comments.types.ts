import { ILoadState } from 'src/redux/store.enums';

export type ICommentModule = 'LEAD';

export interface IComment {
    comment_t_uuid: null;
    record_uuid: string;
    table_name: string;
    comment_remark: string;
    created_by_name: string;
    created_by_uuid: string | null;
    modified_by_name: string | null;
    modified_by_uuid: string | null;
    status: 'ACTIVE' | 'INACTIVE';
    module_uuid?: string;
    create_ts?: string;
    insert_ts?: string;
    user_name?: string;
}

export interface ICommentState {
    allComments: {
        loading: ILoadState;
        data: IComment[];
        totalRecords: number;
        error: string | null;
        count?: number;
    };
    singleComment: {
        loading: ILoadState;
        data: IComment;
        error: string | null;
    };
}
