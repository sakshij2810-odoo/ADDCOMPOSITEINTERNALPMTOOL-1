import axios_base_api, { server_base_endpoints } from 'src/utils/axios-base-api';

export interface RecordCountItem {
  status: string;
  count: number;
}

export interface RecordCountsResponse {
  success: boolean;
  message: string;
  data: RecordCountItem[];
}

export type DurationType = 'ALL_TIMES' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'THIS_YEAR' | 'CUSTOM';
export type TableName = 'task_module_wise' | 'project_fact' | 'users' | 'op_work_packages' | 'op_projects';

export interface GetRecordCountsParams {
  table_name: TableName;
  duration_type?: DurationType;
  from_date?: string;
  to_date?: string;
  // OpenProject specific filters
  project_uuid?: string;
  project_id?: number;
  search?: string;
  // Work package specific filters
  type_id?: number;
  status_id?: number;
  priority_id?: number;
  assigned_to_uuid?: string;
  // Project specific filters  
  status?: string;
  my_projects?: string;
}

class GeneralApiService {
  async getRecordCounts(params: GetRecordCountsParams): Promise<RecordCountsResponse> {
    const queryParams = new URLSearchParams();
    
    queryParams.append('table_name', params.table_name);
    if (params.duration_type) queryParams.append('duration_type', params.duration_type);
    
    if (params.duration_type !== 'ALL_TIMES') {
      if (params.from_date) queryParams.append('from_date', params.from_date);
      if (params.to_date) queryParams.append('to_date', params.to_date);
    }
    
    // Add OpenProject-specific filters
    if (params.project_uuid) queryParams.append('project_uuid', params.project_uuid);
    if (params.project_id) queryParams.append('project_id', params.project_id.toString());
    if (params.search) queryParams.append('search', params.search);
    if (params.type_id) queryParams.append('type_id', params.type_id.toString());
    if (params.status_id) queryParams.append('status_id', params.status_id.toString());
    if (params.priority_id) queryParams.append('priority_id', params.priority_id.toString());
    if (params.assigned_to_uuid) queryParams.append('assigned_to_uuid', params.assigned_to_uuid);
    if (params.status) queryParams.append('status', params.status);
    if (params.my_projects) queryParams.append('my_projects', params.my_projects);

    const queryString = queryParams.toString();
    const endpoint = `${server_base_endpoints.general.get_record_counts}?${queryString}`;

    try {
      const response = await axios_base_api.get(endpoint);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch record counts:', error);
      throw error;
    }
  }
}

export const generalApiService = new GeneralApiService();
