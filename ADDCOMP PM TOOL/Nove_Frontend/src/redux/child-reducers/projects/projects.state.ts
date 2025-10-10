import { ILoadState } from 'src/redux/store.enums';
import { IProject, IProjectState } from './projects.types';

export const initialProject: IProject = {
  project_uuid: null,
  project_name: '',
  legal_entity: null,
  project_manager_name: null,
  project_manager_uuid: null,
  finance_manager_uuid: null,
  finance_manager_name: null,
  start_date: null,
  end_date: null,
  remarks: null,
  status: 'ACTIVE',
  billing_company_uuid: null,
  billing_company_name: null,
  project_id: null,
  title: null,
  created_by_name: null,
  estimated_days: null,
  actual_days: null,
  budget: null,
  actual_cost: null,
  client_uuid: null,
  client_name: null,
  google_drive_folder_id: null,
  google_calendar_id: null,
  google_chat_space_id: null,
  tags: null,
  metadata: null,
};

export const initialProjectState: IProjectState = {
  list: [],
  totalRecords: 0,
  loading: ILoadState.pending,
  project: initialProject,
  projectLoading: ILoadState.pending,
  error: null,
};
