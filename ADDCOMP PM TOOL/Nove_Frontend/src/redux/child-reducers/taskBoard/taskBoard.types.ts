import { ILoadState } from 'src/redux/store.enums';
import { IAssignee } from '../taskList/taskList.types';

export interface ITaskBoardState {
  data: ITaskBaord;
  loading: ILoadState;
}

export interface ITaskBoardItem {
  id: number | string;
  task_uuid: string;
  type: 'project';
  type_name: string;
  type_uuid: string;
  project_manager_uuid: string | null;
  project_manager: string | null;
  title: string;
  description: string | null;
  due_date: string;
  upload_file: string | null;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  category_name: string | null;
  category_uuid: string | null;
  assignee: IAssignee[];
  time_taken: string | null;
  status: 'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED' | 'ARCHIVE' | 'CANCELLED';
  create_ts?: string;
  insert_ts?: string;
  parent_uuid: string;
  billing_company_uuid: string;
  billing_company_branch_name: string | null;
  billing_company_name: string | null;
  is_expanded: number;
}

export interface ITaskBaord {
  assigned_to_id: number | null;
  TODO: ITaskBoardItem[];
  PROGRESS: ITaskBoardItem[];
  HOLD: ITaskBoardItem[];
  COMPLETED: ITaskBoardItem[];
  ARCHIVE: ITaskBoardItem[];
  priority: string | null;
  status: string;
  create_ts?: string;
  insert_ts?: string;
}
