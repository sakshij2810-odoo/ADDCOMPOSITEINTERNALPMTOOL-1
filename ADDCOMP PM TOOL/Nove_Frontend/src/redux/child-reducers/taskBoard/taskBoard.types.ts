import { ILoadState } from 'src/redux/store.enums';
import { IAssignee } from '../taskList/taskList.types';

export interface ITaskBoardState {
  data: ITaskBaord;
  loading: ILoadState;
}

export interface ITaskBoardItem {
  task_user_taskboard_id?: number;
  task_uuid: string;
  assignee: IAssignee[];
  parent_uuid: string;
  parent_story_uuid: string | null;
  billing_company_uuid: string;
  billing_company_name: string | null;
  billing_company_branch_uuid: string | null;
  billing_company_branch_name: string | null;
  type: 'project';
  type_name: string;
  type_uuid: string;
  title: string;
  task_type: string | null;
  description: string | null;
  due_date: string;
  schedule_date: string | null;
  schedule_status: string | null;
  upload_file: string[] | string | null;
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | null;
  time_taken: string | null;
  is_expanded: number | null;
  category_name: string | null;
  category_uuid: string | null;
  project_manager: string | null;
  project_manager_uuid: string | null;
  status: 'NOT_ASSIGNED' | 'ASSIGNED' | 'WORKING_ON_IT' | 'STUCK' | 'DONE' | 'CANCELLED' | 
          'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED' | 'ARCHIVE' | 'QC' | 'DEPLOYED' | 'READY_TO_PUBLISH';
  overdue: string | null;
  derived_status_uuid: string | null;
  expected_time: string;
  estimated_time: string;
  created_by_uuid: string | null;
  created_by_name: string | null;
  modified_by_uuid: string | null;
  modified_by_name: string | null;
  create_ts?: string;
  insert_ts?: string;
  id?: number | string;
}

export interface ITaskBaord {
  assigned_to_id: number | null;
  NOT_ASSIGNED?: ITaskBoardItem[];
  ASSIGNED?: ITaskBoardItem[];
  WORKING_ON_IT?: ITaskBoardItem[];
  STUCK?: ITaskBoardItem[];
  DONE?: ITaskBoardItem[];
  CANCELLED?: ITaskBoardItem[];
  // Old status keys for backward compatibility
  TODO?: ITaskBoardItem[];
  PROGRESS?: ITaskBoardItem[];
  HOLD?: ITaskBoardItem[];
  COMPLETED?: ITaskBoardItem[];
  ARCHIVE?: ITaskBoardItem[];
  priority: string | null;
  status: string;
  create_ts?: string;
  insert_ts?: string;
}
