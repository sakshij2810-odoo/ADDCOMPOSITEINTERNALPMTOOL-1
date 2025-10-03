import { ILoadState as LoadState } from "src/redux/store.enums";

export interface ITaskCategoryState {
  list: ITaskCategory[];
  totalRecords: number;
  loading: LoadState;
  TaskCategory: ITaskCategory;
  TaskCategoryLoading: LoadState;
  error: string | null;
}

export interface ITaskCategory {
  category_uuid: string;
  category_name: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";

  // read only
  create_ts?: string;
  insert_ts?: string;
  rowId?: string;
}
