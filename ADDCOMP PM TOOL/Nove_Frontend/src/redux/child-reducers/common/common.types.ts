import { IFileUpload } from 'src/mui-components/FileUpload/FileUpload.type';
import { ILoadState } from 'src/redux/store.enums';

export interface ICommonState {
  policies: {
    list: IPolicies[];
    loadState: ILoadState;
  };
  generalHistory: {
    list: IGeneralHistory[];
    loading: ILoadState;
  };

  activityComment: {
    list: IActivityComment[];
    loading: ILoadState;
  };
  recordCounts: {
    list: IRecordCount[];
    loading: ILoadState;
  };
  columns: {
    loading: ILoadState;
    data: string[];
    error: string | null;
  };
  endPointsByModule: IEndpointsState;
  modules: {
    tableNames: {
      loading: ILoadState;
      data: string[];
      error: string | null;
    };
    tableViews: {
      loading: ILoadState;
      data: string[];
      error: string | null;
    };
  };
  taskStatuses: {
    loading: ILoadState;
    data: IStatusOption[];
    error: string | null;
  };
  projectStatuses: {
    loading: ILoadState;
    data: IStatusOption[];
    error: string | null;
  };
}

export interface IStatusOption {
  status_code: string;
  status_label: string;
  status_description: string | null;
  status_color: string;
  display_order: number;
  is_active: boolean;
}

export interface IEndpointsState {
  loading: ILoadState;
  data: {
    [key: string]: string[];
  }; // Replace 'any' with your actual endpoint type if available
  error: string | null;
}

export interface IPolicies {
  type: string;
  subTypes: {
    policy_id: number;
    name: string;
  }[];
}

export interface IGeneralHistory {
  insert_ts: string;
  [key: string]: any;
}

export interface IRecordCount {
  status: string;
  count: number;
}

export interface IActivityComment {
  comment_t_uuid: string;
  record_uuid: string;
  table_name: string;
  attachment: IFileUpload[];
  comment_remark: string;
  status: string;
  created_by_name: string;
  created_by_uuid: string;
  modified_by_uuid: string;
  create_ts: string;
  insert_ts: string;
}
