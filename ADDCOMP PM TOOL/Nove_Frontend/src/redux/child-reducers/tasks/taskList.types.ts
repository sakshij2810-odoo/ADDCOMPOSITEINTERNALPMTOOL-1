import { IFileUpload } from "src/mui-components/FileUpload/FileUpload.type";

export enum LoadState {
  NotLoaded = "NOT_LOADED",
  InProgress = "IN_PROGRESS",
  Loaded = "LOADED",
  Failed = "FAILED",
}

export interface ITaskListState {
  list: ITaskListItem[];
  totalRecords: number;
  loading: LoadState;
  TaskListItem: ITaskListItem;
  TaskListLoading: LoadState;
  error: string | null;
  subTaskList: ITaskListItem[];
  subTaskListLoading: LoadState;
  subTaskListTotalRecords: number;
}

export interface IAssignee {
  assignee_uuid: string;
  assignee_name: string;
  assignee_email: string;
}

export interface ITaskListItem {
  task_uuid: string;
  type: "project";
  type_name: string;
  type_uuid: string;
  title: string;
  description: string | null;
  due_date: string | null;
  upload_file: IFileUpload[];
  priority: "HIGH" | "MEDIUM" | "LOW";
  time_taken: string | null;
  estimated_time: string;
  schedule_date: string | null;
  schedule_status: string;
  expected_time: string;
  category_name: string | null;
  category_uuid: string | null;
  project_manager: string | null;
  project_manager_uuid: string | null;
  assignee: IAssignee[];
  created_by_name: string | null;
  created_by_uuid: string | null;
  billing_company_uuid: string | null;
  billing_company_name: string | null;
  billing_company_branch_uuid: string | null;
  billing_company_branch_name: string | null;
  status:
    | "TODO"
    | "PROGRESS"
    | "HOLD"
    | "COMPLETED"
    | "ARCHIVE"
    | "QC"
    | "DEPLOYED"
    | "READY_TO_PUBLISH";
  is_expanded?: number;
  parent_uuid?: string;
  subtasks?: ITaskListItem[];
  create_ts?: string;
  insert_ts?: string;
  rowId?: string;
}

export const initialTaskListItem: ITaskListItem = {
  task_uuid: "",
  type: "project",
  type_name: "",
  type_uuid: "",
  project_manager_uuid: null,
  project_manager: null,
  title: "",
  description: null,
  due_date: null,
  upload_file: [],
  priority: "HIGH",
  category_name: null,
  category_uuid: null,
  assignee: [],
  time_taken: null,
  created_by_name: null,
  created_by_uuid: null,
  billing_company_uuid: null,
  billing_company_name: null,
  billing_company_branch_uuid: null,
  billing_company_branch_name: null,
  estimated_time: "",
  expected_time: "",
  schedule_date: null,
  schedule_status: "",
  status: "TODO",
};

export const initialTaskListState: ITaskListState = {
  list: [],
  totalRecords: 0,
  loading: LoadState.NotLoaded,
  TaskListItem: initialTaskListItem,
  TaskListLoading: LoadState.NotLoaded,
  error: null,
  subTaskList: [],
  subTaskListLoading: LoadState.NotLoaded,
  subTaskListTotalRecords: 0,
};
