import { ILoadState } from 'src/redux/store.enums';

export interface IProjectState {
  list: IProject[];
  totalRecords: number;
  loading: ILoadState;
  project: IProject;
  projectLoading: ILoadState;
  error: string | null;
}

export interface IProject {
  project_uuid: string | null;
  project_name: string;
  legal_entity: string | null;
  project_manager_name: string | null;
  project_manager_uuid: string | null;
  finance_manager_name: string | null;
  finance_manager_uuid: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  start_date: string | null;
  end_date: string | null;
  remarks: string | null;
  billing_company_uuid: string | null;
  billing_company_name: string | null;
  project_id: string | null;
  title?: string | null;
  created_by_name: string | null;

  // Financial tracking fields
  estimated_days?: number | null;
  actual_days?: number | null;
  budget?: number | null;
  actual_cost?: number | null;

  // Client information
  client_uuid?: string | null;
  client_name?: string | null;

  // Google integration fields
  google_drive_folder_id?: string | null;
  google_calendar_id?: string | null;
  google_chat_space_id?: string | null;

  // Categorization and metadata
  tags?: string[] | null;
  metadata?: any | null;

  // real only
  create_ts?: string;
  insert_ts?: string;
  rowId?: string;
}
