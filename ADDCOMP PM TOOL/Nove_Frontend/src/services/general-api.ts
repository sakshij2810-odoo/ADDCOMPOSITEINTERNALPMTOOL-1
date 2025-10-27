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
export type TableName = 'task_module_wise' | 'project_fact' | 'users';

export interface GetRecordCountsParams {
  table_name: TableName;
  duration_type?: DurationType;
  from_date?: string;
  to_date?: string;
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
