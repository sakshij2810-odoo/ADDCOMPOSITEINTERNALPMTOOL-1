import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { CONFIG } from 'src/config-global';

export interface Project {
  id?: number;
  project_uuid?: string;
  name: string;
  identifier: string;
  description?: string;
  status?: 'active' | 'archived' | 'on_hold';
  is_public?: boolean;
  start_date?: string;
  due_date?: string;
  progress?: number;
  parent_id?: number;
  parent_name?: string;
  created_by_uuid?: string;
  created_by_name?: string;
  modified_by_uuid?: string;
  modified_by_name?: string;
  create_ts?: string;
  update_ts?: string;
  members_count?: number;
  work_packages_count?: number;
  is_favourite?: boolean;
}

export interface ProjectMember {
  id: number;
  project_id: number;
  user_uuid: string;
  full_name?: string;
  email?: string;
  photo?: string;
  job_title?: string;
  department?: string;
  role_value?: string;
  roles?: Array<{
    role_id: number;
    role_name: string;
  }>;
  created_at?: string;
}

export interface Role {
  id: number;
  name: string;
  position?: number;
  assignable?: boolean;
  builtin?: number;
  permissions?: string;
  created_at?: string;
}

export interface WorkPackage {
  id: number;
  wp_uuid: string;
  wp_number?: string;
  project_id: number;
  subject: string;
  description?: string;
  type_id?: number;
  type_name?: string;
  type_color?: string;
  status_id?: number;
  status_name?: string;
  status_color?: string;
  status_is_closed?: boolean;
  priority_id?: number;
  priority_name?: string;
  priority_color?: string;
  assigned_to_uuid?: string;
  assigned_to_name?: string;
  assigned_to_photo?: string;
  author_uuid?: string;
  author_name?: string;
  parent_id?: number;
  parent_subject?: string;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  remaining_hours?: number;
  spent_hours?: number;
  done_ratio?: number;
  closed_on?: string;
  created_by_name?: string;
  modified_by_name?: string;
  create_ts?: string;
  update_ts?: string;
  project_uuid?: string;
  project_name?: string;
  project_identifier?: string;
  project?: Project;
  progress?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  total?: number;
  pagination?: {
    total: number;
    limit: number;
    offset: number;
    page: number;
    totalPages: number;
  };
  meta?: {
    sortBy?: string;
    sortOrder?: string;
    filters?: Record<string, any>;
    projectUuid?: string;
  };
  error?: {
    code: string;
    message: string;
  };
  timestamp?: string;
}

class OpenProjectService {
  private api: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = `${CONFIG.serverBaseUrl}/api/v1/openproject`;

    this.api = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('jwt_access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        console.log(`📡 [OPENPROJECT API] ${config.method?.toUpperCase()} ${config.url}`);
        console.log(`📡 [OPENPROJECT API] Token present: ${token ? 'YES ✅' : 'NO ❌'}`);
        return config;
      },
      (error) => {
        console.error('❌ [OPENPROJECT API] Request error:', error);
        return Promise.reject(error);
      }
    );

    this.api.interceptors.response.use(
      (response) => {
        console.log(`✅ [OPENPROJECT API] Response:`, response.data);
        return response;
      },
      (error) => {
        console.error(
          '❌ [OPENPROJECT API] Response error:',
          error.response?.data || error.message
        );
        
        // Handle expired token (403 Forbidden with token error)
        if (error.response?.status === 403 && 
            (error.response?.data?.error?.code === 'FORBIDDEN' || 
             error.response?.data?.error?.message?.includes('token'))) {
          console.warn('🔐 [OPENPROJECT API] Token expired or invalid, clearing session');
          localStorage.removeItem('jwt_access_token');
          localStorage.removeItem('user_info');
          // Redirect to login
          window.location.href = '/auth/jwt/sign-in?returnTo=/openProject/gantt';
        }
        
        return Promise.reject(error);
      }
    );
  }

  async getProjects(params?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
    my_projects?: string;
    favourite?: string;
    sort_by?: string;
  }): Promise<ApiResponse<Project[]>> {
    const response = await this.api.get('/projects', { params });
    return response.data;
  }

  async getStatusCounts(params?: {
    my_projects?: string;
    search?: string;
  }): Promise<ApiResponse<Array<{ status: string; count: number }>>> {
    const response = await this.api.get('/projects/status-counts', { params });
    return response.data;
  }

  async getProjectByUuid(uuid: string): Promise<ApiResponse<Project>> {
    const response = await this.api.get(`/projects/${uuid}`);
    return response.data;
  }

  async createProject(project: Partial<Project>): Promise<ApiResponse<Project>> {
    const response = await this.api.post('/projects', project);
    return response.data;
  }

  async updateProject(uuid: string, project: Partial<Project>): Promise<ApiResponse<Project>> {
    const response = await this.api.put(`/projects/${uuid}`, project);
    return response.data;
  }

  async archiveProject(uuid: string): Promise<ApiResponse<Project>> {
    const response = await this.api.patch(`/projects/${uuid}/archive`);
    return response.data;
  }

  async addProjectToFavourites(uuid: string): Promise<ApiResponse<{ project_uuid: string; is_favourite: boolean }>> {
    const response = await this.api.post(`/projects/${uuid}/favourite`);
    return response.data;
  }

  async removeProjectFromFavourites(uuid: string): Promise<ApiResponse<{ project_uuid: string; is_favourite: boolean }>> {
    const response = await this.api.delete(`/projects/${uuid}/favourite`);
    return response.data;
  }

  async deleteProject(uuid: string): Promise<ApiResponse<Project>> {
    const response = await this.api.delete(`/projects/${uuid}`);
    return response.data;
  }

  async getProjectMembers(projectUuid: string): Promise<ApiResponse<ProjectMember[]>> {
    const response = await this.api.get(`/projects/${projectUuid}/members`);
    return response.data;
  }

  async addProjectMember(
    projectUuid: string,
    data: { user_uuid: string; role_ids?: number[] }
  ): Promise<ApiResponse<ProjectMember>> {
    const response = await this.api.post(`/projects/${projectUuid}/members`, data);
    return response.data;
  }

  async updateMemberRoles(
    projectUuid: string,
    memberId: number,
    roleIds: number[]
  ): Promise<ApiResponse<{ member_id: number; role_ids: number[] }>> {
    const response = await this.api.put(`/projects/${projectUuid}/members/${memberId}/roles`, {
      role_ids: roleIds,
    });
    return response.data;
  }

  async removeProjectMember(
    projectUuid: string,
    memberId: number
  ): Promise<ApiResponse<ProjectMember>> {
    const response = await this.api.delete(`/projects/${projectUuid}/members/${memberId}`);
    return response.data;
  }

  async getRoles(): Promise<ApiResponse<Role[]>> {
    const response = await this.api.get('/roles');
    return response.data;
  }

  async getTypes(): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/types');
    return response.data;
  }

  async getStatuses(): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/statuses');
    return response.data;
  }

  async getPriorities(): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/priorities');
    return response.data;
  }

  // Work Packages API
  async getAllWorkPackages(
    params?: {
      type_id?: number;
      status_id?: number;
      priority_id?: number;
      assigned_to_uuid?: string;
      project_uuid?: string;
      search?: string;
      limit?: number;
      offset?: number;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
      // View-based filters
      view_type?: 'all_open' | 'overdue' | 'recently_created' | 'created_by_me' | 'assigned_to_me';
      created_by_me?: string;
      assigned_to_me?: string;
      overdue?: string;
      open_only?: string;
    }
  ): Promise<ApiResponse<WorkPackage[]>> {
    const response = await this.api.get('/work-packages', { params });
    return response.data;
  }

  async getWorkPackages(
    projectUuid: string,
    params?: {
      type_id?: number;
      status_id?: number;
      priority_id?: number;
      assigned_to_uuid?: string;
      search?: string;
      limit?: number;
      offset?: number;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
    }
  ): Promise<ApiResponse<WorkPackage[]>> {
    const response = await this.api.get(`/projects/${projectUuid}/work-packages`, { params });
    return response.data;
  }

  async getWorkPackageByUuid(wpUuid: string): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.get(`/work-packages/${wpUuid}`);
    return response.data;
  }

  async getWorkPackageById(wpId: number): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.get(`/work-packages/${wpId}`);
    return response.data;
  }

  async createWorkPackage(
    projectUuid: string,
    data: {
      subject: string;
      description?: string;
      type_id?: number;
      status_id?: number;
      priority_id?: number;
      assigned_to_uuid?: string;
      parent_id?: number;
      start_date?: string;
      due_date?: string;
      estimated_hours?: number;
      remaining_hours?: number;
      done_ratio?: number;
    }
  ): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.post(`/projects/${projectUuid}/work-packages`, data);
    return response.data;
  }

  async updateWorkPackage(
    wpUuid: string,
    data: Partial<{
      subject: string;
      description: string;
      type_id: number;
      status_id: number;
      priority_id: number;
      assigned_to_uuid: string;
      parent_id: number;
      start_date: string;
      due_date: string;
      estimated_hours: number;
      remaining_hours: number;
      done_ratio: number;
    }>
  ): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.put(`/work-packages/${wpUuid}`, data);
    return response.data;
  }

  async deleteWorkPackage(wpUuid: string): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.delete(`/work-packages/${wpUuid}`);
    return response.data;
  }
}

export const openProjectService = new OpenProjectService();
export default openProjectService;
