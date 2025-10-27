import { IFileUpload } from 'src/mui-components/FileUpload/FileUpload.type';
import { ILoadState as LoadState } from 'src/redux/store.enums';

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
  type: 'project';
  type_name: string;
  type_uuid: string;
  title: string;
  description: string | null;
  due_date: string | null;
  upload_file: IFileUpload[];
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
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
    | 'NOT_ASSIGNED'
    | 'ASSIGNED'
    | 'WORKING_ON_IT'
    | 'STUCK'
    | 'DONE'
    | 'CANCELLED'
    // Old status values for backward compatibility
    | 'TODO'
    | 'PROGRESS'
    | 'HOLD'
    | 'COMPLETED'
    | 'ARCHIVE'
    | 'QC'
    | 'DEPLOYED'
    | 'READY_TO_PUBLISH';
  task_status:
    | 'NOT_ASSIGNED'
    | 'ASSIGNED'
    | 'WORKING_ON_IT'
    | 'STUCK'
    | 'DONE'
    | 'CANCELLED'
    // Old status values for backward compatibility
    | 'TODO'
    | 'PROGRESS'
    | 'HOLD'
    | 'COMPLETED'
    | 'ARCHIVE'
    | 'QC'
    | 'DEPLOYED'
    | 'READY_TO_PUBLISH';
  is_expanded?: number;
  parent_uuid?: string; // Present only in subtasks
  subtasks?: ITaskListItem[]; // Recursive structure for nested subtasks

  // read only
  create_ts?: string;
  insert_ts?: string;
  rowId?: string;
}
