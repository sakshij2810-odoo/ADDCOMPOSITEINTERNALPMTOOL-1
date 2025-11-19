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

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  total?: number;
  limit?: number;
  offset?: number;
  error?: {
    code: string;
    message: string;
  };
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
        console.error('❌ [OPENPROJECT API] Response error:', error.response?.data || error.message);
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

  async removeProjectMember(projectUuid: string, memberId: number): Promise<ApiResponse<ProjectMember>> {
    const response = await this.api.delete(`/projects/${projectUuid}/members/${memberId}`);
    return response.data;
  }

  async getRoles(): Promise<ApiResponse<Role[]>> {
    const response = await this.api.get('/roles');
    return response.data;
  }
}

export const openProjectService = new OpenProjectService();
export default openProjectService;
