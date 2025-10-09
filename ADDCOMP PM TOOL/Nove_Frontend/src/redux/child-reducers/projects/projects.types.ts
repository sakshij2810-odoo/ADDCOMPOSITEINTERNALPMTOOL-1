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
  project_uuid: string;
  project_name: string;
  legal_entity: string | null;
  project_manager_name: string;
  project_manager_uuid: string;
  finance_manager_name: string;
  finance_manager_uuid: string;
  status: 'ACTIVE' | 'INACTIVE';
  start_date: string | null;
  end_date: string | null;
  remarks: string | null;
  billing_company_uuid: string | null;
  billing_company_name: string | null;
  project_id: string;
  title?: string | null;
  created_by_name: string;

  // real only
  create_ts?: string;
  insert_ts?: string;
  rowId?: string;
}
