import { ILoadState } from 'src/redux/store.enums';
import { IProject, IProjectState } from './projects.types';

export const initialProject: IProject = {
  project_uuid: '',
  project_name: '',
  legal_entity: null,
  project_manager_name: '',
  project_manager_uuid: '',
  finance_manager_uuid: '',
  finance_manager_name: '',
  start_date: null,
  end_date: null,
  remarks: null,
  status: 'ACTIVE',
  billing_company_uuid: null,
  billing_company_name: null,
  project_id: '',
  title: '',
  created_by_name: '',
};

export const initialProjectState: IProjectState = {
  list: [],
  totalRecords: 0,
  loading: ILoadState.pending,
  project: initialProject,
  projectLoading: ILoadState.pending,
  error: null,
};
