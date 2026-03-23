import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { CONFIG } from 'src/config-global';

export interface Project {
  id?: number;
  project_uuid?: string;
  name: string;
  identifier: string;
  description?: string;
  guidelines?: string;
  status?: 'active' | 'archived' | 'on_hold';
  is_public?: boolean;
  start_date?: string;
  due_date?: string;
  progress?: number;
  color?: string;
  parent_id?: number;
  parent_name?: string;
  created_by_uuid?: string;
  created_by_name?: string;
  project_manager_name?: string;
  modified_by_uuid?: string;
  modified_by_name?: string;
  create_ts?: string;
  update_ts?: string;
  members_count?: number;
  work_packages_count?: number;
  is_favourite?: boolean;
  member_emails?: string[];
  member_uuids?: string[];
  google_sync_enabled?: boolean;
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
  parent_task_uuid?: string; // For sub-tasks: links to parent task's wp_uuid
  parent_subject?: string;
  work_package_group_id?: number;
  work_package_group_uuid?: string;
  work_package_group_name?: string;
  work_package_group_color?: string;
  start_date?: string;
  due_date?: string;
  start_time?: string;  // Time-based scheduling (HH:MM format)
  end_time?: string;    // Time-based scheduling (HH:MM format)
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

export interface WorkPackageGroup {
  id: number;
  group_uuid: string;
  project_id: number;
  project_uuid?: string;
  project_name?: string;
  name: string;
  description?: string;
  status: 'open' | 'in_progress' | 'completed' | 'on_hold';
  start_date?: string;
  due_date?: string;
  position: number;
  progress: number;
  color?: string;
  task_count?: number;
  tasks?: WorkPackage[];
  created_by_uuid?: string;
  created_by_name?: string;
  created_by_first_name?: string;
  created_by_last_name?: string;
  modified_by_uuid?: string;
  modified_by_name?: string;
  modified_by_first_name?: string;
  modified_by_last_name?: string;
  create_ts?: string;
  update_ts?: string;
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
  private availabilityApi: AxiosInstance;
  private approvalApi: AxiosInstance;
  private notificationApi: AxiosInstance;
  private baseURL: string;

  private setupInterceptors(apiInstance: AxiosInstance, logPrefix: string) {
    apiInstance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('jwt_access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        console.log(`📡 [${logPrefix}] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error(`❌ [${logPrefix}] Request error:`, error);
        return Promise.reject(error);
      }
    );

    apiInstance.interceptors.response.use(
      (response) => {
        console.log(`✅ [${logPrefix}] Response:`, response.data);
        return response;
      },
      (error) => {
        console.error(
          `❌ [${logPrefix}] Response error:`,
          error.response?.data || error.message
        );
        
        if (error.response?.status === 403 && 
            (error.response?.data?.error?.code === 'FORBIDDEN' || 
             error.response?.data?.error?.message?.includes('token'))) {
          console.warn(`🔐 [${logPrefix}] Token expired or invalid, clearing session`);
          localStorage.removeItem('jwt_access_token');
          localStorage.removeItem('user_info');
          window.location.href = '/auth/jwt/sign-in?returnTo=/openProject/gantt';
        }
        
        return Promise.reject(error);
      }
    );
  }

  constructor() {
    this.baseURL = `${CONFIG.serverBaseUrl}/api/v1/openproject`;

    this.api = axios.create({
      baseURL: this.baseURL,
      headers: { 'Content-Type': 'application/json' },
    });
    this.setupInterceptors(this.api, 'OPENPROJECT API');

    this.availabilityApi = axios.create({
      baseURL: `${CONFIG.serverBaseUrl}/api/v1/availability`,
      headers: { 'Content-Type': 'application/json' },
    });
    this.setupInterceptors(this.availabilityApi, 'AVAILABILITY API');

    this.approvalApi = axios.create({
      baseURL: `${CONFIG.serverBaseUrl}/api/v1/approval-workflow`,
      headers: { 'Content-Type': 'application/json' },
    });
    this.setupInterceptors(this.approvalApi, 'APPROVAL API');

    this.notificationApi = axios.create({
      baseURL: `${CONFIG.serverBaseUrl}/api/v1/notification-events`,
      headers: { 'Content-Type': 'application/json' },
    });
    this.setupInterceptors(this.notificationApi, 'NOTIFICATION API');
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

  async deleteProject(uuid: string, deleteGoogleResources: boolean = false): Promise<ApiResponse<Project>> {
    const response = await this.api.delete(`/projects/${uuid}`, {
      params: { deleteGoogleResources: deleteGoogleResources ? 'true' : 'false' }
    });
    return response.data;
  }

  async getProjectGoogleSyncInfo(uuid: string): Promise<ApiResponse<{
    hasGoogleSync: boolean;
    hasChatSpace: boolean;
    chatSpaceName: string | null;
    chatSpaceId: string | null;
    taskListCount: number;
  }>> {
    const response = await this.api.get(`/projects/${uuid}/google-sync-info`);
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
      work_package_group_uuid?: string;
      search?: string;
      limit?: number;
      offset?: number;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
      // View-based filters
      view_type?: 'all_open' | 'overdue' | 'recently_created' | 'created_by_me' | 'assigned_to_me' | 'my_tasks';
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
      work_package_group_uuid?: string;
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
      parent_task_uuid?: string; // For sub-tasks: links to parent task's wp_uuid
      work_package_group_uuid?: string;
      start_date?: string;
      due_date?: string;
      start_time?: string;
      end_time?: string;
      estimated_hours?: number;
      remaining_hours?: number;
      done_ratio?: number;
    }
  ): Promise<ApiResponse<WorkPackage>> {
    console.log('[openProjectService] Creating work package with data:', data);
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
      parent_task_uuid: string; // For sub-tasks
      start_date: string;
      due_date: string;
      start_time: string;
      end_time: string;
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

  // ===========================================
  // SUB-TASKS API (4th tier hierarchy)
  // ===========================================
  
  async getSubTasks(
    parentTaskUuid: string,
    params?: { limit?: number; offset?: number }
  ): Promise<ApiResponse<WorkPackage[]>> {
    const response = await this.api.get(`/work-packages/${parentTaskUuid}/sub-tasks`, { params });
    return response.data;
  }

  async createSubTask(
    parentTaskUuid: string,
    data: {
      subject: string;
      description?: string;
      type_id?: number;
      status_id?: number;
      priority_id?: number;
      assigned_to_uuid?: string;
      start_date?: string;
      due_date?: string;
      start_time?: string;
      end_time?: string;
      estimated_hours?: number;
      remaining_hours?: number;
      done_ratio?: number;
    }
  ): Promise<ApiResponse<WorkPackage>> {
    console.log('[openProjectService] Creating sub-task with data:', { parentTaskUuid, ...data });
    const response = await this.api.post(`/tasks/${parentTaskUuid}/sub-tasks`, data);
    return response.data;
  }

  async updateSubTask(
    subTaskUuid: string,
    data: Partial<{
      subject: string;
      description: string;
      type_id: number;
      status_id: number;
      priority_id: number;
      assigned_to_uuid: string;
      start_date: string;
      due_date: string;
      start_time: string;
      end_time: string;
      estimated_hours: number;
      remaining_hours: number;
      done_ratio: number;
    }>
  ): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.put(`/sub-tasks/${subTaskUuid}`, data);
    return response.data;
  }

  async deleteSubTask(subTaskUuid: string): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.delete(`/sub-tasks/${subTaskUuid}`);
    return response.data;
  }

  // ===========================================
  // WORK PACKAGE GROUPS API
  // ===========================================
  async getWorkPackageGroups(
    params?: {
      project_uuid?: string;
      status?: string;
      search?: string;
      limit?: number;
      offset?: number;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
    }
  ): Promise<ApiResponse<WorkPackageGroup[]>> {
    const response = await this.api.get('/work-package-groups', { params });
    return response.data;
  }

  async getWorkPackageGroup(groupUuid: string): Promise<ApiResponse<WorkPackageGroup>> {
    const response = await this.api.get(`/work-package-groups/${groupUuid}`);
    return response.data;
  }

  async createWorkPackageGroup(
    data: {
      project_uuid: string;
      name: string;
      description?: string;
      status?: string;
      start_date?: string;
      due_date?: string;
      position?: number;
      color?: string;
    }
  ): Promise<ApiResponse<WorkPackageGroup>> {
    const response = await this.api.post('/work-package-groups', data);
    return response.data;
  }

  async updateWorkPackageGroup(
    groupUuid: string,
    data: Partial<{
      name: string;
      description: string;
      status: string;
      start_date: string;
      due_date: string;
      position: number;
      progress: number;
      color: string;
      assigned_to_uuid: string;
      priority_id: number;
    }>
  ): Promise<ApiResponse<WorkPackageGroup>> {
    const response = await this.api.put(`/work-package-groups/${groupUuid}`, data);
    return response.data;
  }

  async deleteWorkPackageGroup(groupUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.delete(`/work-package-groups/${groupUuid}`);
    return response.data;
  }

  async getWorkPackageGroupDeletionPreview(groupUuid: string): Promise<ApiResponse<{
    group_uuid: string;
    group_name: string;
    tasks_count: number;
  }>> {
    const response = await this.api.get(`/work-package-groups/${groupUuid}/deletion-preview`);
    return response.data;
  }

  async getProjectDeletionPreview(projectUuid: string): Promise<ApiResponse<{
    project_uuid: string;
    project_name: string;
    work_package_groups_count: number;
    tasks_count: number;
  }>> {
    const response = await this.api.get(`/projects/${projectUuid}/deletion-preview`);
    return response.data;
  }

  async getWorkPackageGroupTasks(groupUuid: string): Promise<ApiResponse<WorkPackage[]>> {
    const response = await this.api.get(`/work-package-groups/${groupUuid}/tasks`);
    return response.data;
  }

  async assignTasksToGroup(groupUuid: string, taskUuids: string[]): Promise<ApiResponse<any>> {
    const response = await this.api.post(`/work-package-groups/${groupUuid}/tasks`, { task_uuids: taskUuids });
    return response.data;
  }

  async removeTasksFromGroup(groupUuid: string, taskUuids: string[]): Promise<ApiResponse<any>> {
    const response = await this.api.delete(`/work-package-groups/${groupUuid}/tasks`, { data: { task_uuids: taskUuids } });
    return response.data;
  }

  async getTimeEntryActivities(): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/time-tracking/activities');
    return response.data;
  }

  async createTimeEntryActivity(data: { name: string; position?: number; is_default?: boolean }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/time-tracking/activities', data);
    return response.data;
  }

  async getTimeEntries(params?: {
    project_uuid?: string;
    wp_uuid?: string;
    from_date?: string;
    to_date?: string;
    my_entries_only?: string;
    limit?: number;
    offset?: number;
    sort_by?: string;
    sort_order?: string;
  }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/time-tracking/time-entries', { params });
    return response.data;
  }

  async getTimeEntry(entryUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.get(`/time-tracking/time-entries/${entryUuid}`);
    return response.data;
  }

  async createTimeEntry(data: {
    wp_uuid?: string;
    project_uuid?: string;
    activity_id?: number;
    hours: number;
    comments?: string;
    spent_on: string;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/time-tracking/time-entries', data);
    return response.data;
  }

  async updateTimeEntry(entryUuid: string, data: {
    activity_id?: number;
    hours?: number;
    comments?: string;
    spent_on?: string;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.put(`/time-tracking/time-entries/${entryUuid}`, data);
    return response.data;
  }

  async deleteTimeEntry(entryUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.delete(`/time-tracking/time-entries/${entryUuid}`);
    return response.data;
  }

  async getTimeEntrySummaryByDate(params?: {
    from_date?: string;
    to_date?: string;
    my_entries_only?: string;
  }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/time-tracking/time-entries/summary/by-date', { params });
    return response.data;
  }

  async getTimeEntrySummaryByProject(params?: {
    from_date?: string;
    to_date?: string;
    my_entries_only?: string;
  }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/time-tracking/time-entries/summary/by-project', { params });
    return response.data;
  }

  async getTimeCalendarData(year: number, month: number): Promise<ApiResponse<any>> {
    const response = await this.api.get(`/time-tracking/time-entries/calendar/${year}/${month}`);
    return response.data;
  }

  async getTimeWeekData(year: number, week: number): Promise<ApiResponse<any>> {
    const response = await this.api.get(`/time-tracking/time-entries/week/${year}/${week}`);
    return response.data;
  }

  async getCostTypes(): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/budgets/cost-types');
    return response.data;
  }

  async createCostType(data: { name: string; unit?: string; unit_plural?: string; default_rate?: number }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/budgets/cost-types', data);
    return response.data;
  }

  async getCostEntries(params?: {
    project_uuid?: string;
    wp_uuid?: string;
    from_date?: string;
    to_date?: string;
    limit?: number;
    offset?: number;
  }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/budgets/cost-entries', { params });
    return response.data;
  }

  async createCostEntry(data: {
    wp_uuid?: string;
    project_uuid?: string;
    cost_type_id: number;
    units: number;
    cost_per_unit?: number;
    comments?: string;
    spent_on: string;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/budgets/cost-entries', data);
    return response.data;
  }

  async updateCostEntry(entryUuid: string, data: Partial<{
    cost_type_id: number;
    units: number;
    cost_per_unit: number;
    comments: string;
    spent_on: string;
  }>): Promise<ApiResponse<any>> {
    const response = await this.api.put(`/budgets/cost-entries/${entryUuid}`, data);
    return response.data;
  }

  async deleteCostEntry(entryUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.delete(`/budgets/cost-entries/${entryUuid}`);
    return response.data;
  }

  async getBudgets(params?: { project_uuid?: string; limit?: number; offset?: number }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/budgets/budgets', { params });
    return response.data;
  }

  async getBudget(budgetUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.get(`/budgets/budgets/${budgetUuid}`);
    return response.data;
  }

  async createBudget(data: {
    project_uuid: string;
    subject: string;
    description?: string;
    fixed_date?: string;
    base_amount?: number;
    labor_costs?: { user_uuid: string; hours: number; hourly_rate?: number }[];
    unit_costs?: { cost_type_id: number; units: number; cost_per_unit?: number }[];
  }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/budgets/budgets', data);
    return response.data;
  }

  async updateBudget(budgetUuid: string, data: Partial<{
    subject: string;
    description: string;
    fixed_date: string;
    base_amount: number;
    labor_costs: { user_uuid: string; hours: number; hourly_rate?: number }[];
    unit_costs: { cost_type_id: number; units: number; cost_per_unit?: number }[];
  }>): Promise<ApiResponse<any>> {
    const response = await this.api.put(`/budgets/budgets/${budgetUuid}`, data);
    return response.data;
  }

  async deleteBudget(budgetUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.delete(`/budgets/budgets/${budgetUuid}`);
    return response.data;
  }

  async getCostReport(params?: {
    project_uuid?: string;
    from_date?: string;
    to_date?: string;
    group_by?: 'project' | 'user' | 'work_package';
  }): Promise<ApiResponse<any>> {
    const response = await this.api.get('/budgets/cost-report', { params });
    return response.data;
  }

  async getTeamMembers(params?: { project_uuid?: string; include_all?: string }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/team-planner/team-members', { params });
    return response.data;
  }

  async getTeamWorkload(params?: {
    user_uuids?: string;
    project_uuid?: string;
    start_date?: string;
    view?: '1week' | '2weeks' | '4weeks' | '8weeks';
    include_projects?: string;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.get('/team-planner/workload', { params });
    return response.data;
  }

  async getTeamCalendarData(params?: {
    assignee_uuids?: string;
    project_uuid?: string;
    start_date?: string;
    end_date?: string;
    include_projects?: string;
  }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/team-planner/calendar-data', { params });
    return response.data;
  }

  async scheduleWorkPackage(wpUuid: string, data: {
    start_date?: string;
    due_date?: string;
    assigned_to_uuid?: string;
  }): Promise<ApiResponse<WorkPackage>> {
    const response = await this.api.put(`/team-planner/work-packages/${wpUuid}/schedule`, data);
    return response.data;
  }

  async getTeamCapacity(params: {
    user_uuids?: string;
    start_date: string;
    end_date: string;
    hours_per_day?: number;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.get('/team-planner/capacity', { params });
    return response.data;
  }

  async getTeamPlannerViews(params?: { project_uuid?: string }): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/team-planner/views', { params });
    return response.data;
  }

  async createTeamPlannerView(data: {
    name: string;
    project_uuid?: string;
    filters?: Record<string, any>;
    columns?: string[];
    sort_by?: string;
    is_public?: boolean;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/team-planner/views', data);
    return response.data;
  }

  async getGoogleSyncStatus(projectUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.get(`/google-sync/projects/${projectUuid}/sync-status`);
    return response.data;
  }

  async getUserGoogleSpaces(): Promise<ApiResponse<{ spaces: Array<{
    space_id: string;
    space_name: string;
    space_type: string;
    space_full_name: string;
    member_count: number;
  }> }>> {
    const response = await this.api.get('/google-sync/user/spaces');
    return response.data;
  }

  async linkProjectToGoogleSpace(projectUuid: string, data: {
    google_space_id: string;
    google_space_name?: string;
    google_task_list_id?: string;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.post(`/google-sync/projects/${projectUuid}/link-space`, data);
    return response.data;
  }

  async unlinkProjectFromGoogleSpace(projectUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.post(`/google-sync/projects/${projectUuid}/unlink-space`);
    return response.data;
  }

  async toggleProjectGoogleSync(projectUuid: string, enabled: boolean): Promise<ApiResponse<any>> {
    const response = await this.api.post(`/google-sync/projects/${projectUuid}/toggle-sync`, { enabled });
    return response.data;
  }

  async syncWorkPackageToGoogle(wpId: string | number): Promise<ApiResponse<any>> {
    const response = await this.api.post(`/google-sync/work-packages/${wpId}/sync-to-google`);
    return response.data;
  }

  async getGoogleSyncLog(params?: { entity_type?: string; entity_id?: number; limit?: number }): Promise<ApiResponse<{ logs: any[] }>> {
    const response = await this.api.get('/google-sync/sync-log', { params });
    return response.data;
  }

  // Availability API
  async checkUserAvailability(userUuid: string, date: string): Promise<ApiResponse<{
    isAvailable: boolean;
    reason?: string;
    type?: string;
    details?: any;
  }>> {
    const response = await this.availabilityApi.get(`/check/${userUuid}`, { params: { date } });
    return response.data;
  }

  async checkAssignmentConflicts(assigneeUuid: string, startDate?: string, dueDate?: string, excludeWpUuid?: string): Promise<ApiResponse<{
    hasConflicts: boolean;
    conflicts: Array<{
      date: string;
      type: 'weekend' | 'holiday' | 'leave' | 'existing_task';
      reason: string;
    }>;
  }>> {
    const response = await this.availabilityApi.post('/check-assignment-conflicts', {
      assigneeUuid,
      startDate,
      dueDate,
      excludeWpUuid,
    });
    return response.data;
  }

  // Approval Workflow API
  async checkAndRequestApproval(data: {
    workPackageId: number;
    projectId?: number;
    assigneeUuid: string;
    requesterUuid: string;
    requesterName: string;
    startDate?: string;
    dueDate?: string;
    forceAssign?: boolean;
  }): Promise<ApiResponse<{
    assigned: boolean;
    conflicts: Array<{ date: string; type: string; reason: string }>;
    approvalRequired: boolean;
    approvalRequest?: any;
    warning?: string;
  }>> {
    const response = await this.approvalApi.post('/check-and-request', data);
    return response.data;
  }

  async getPendingApprovals(userUuid: string): Promise<ApiResponse<{
    requests: any[];
    count: number;
  }>> {
    const response = await this.approvalApi.get(`/pending/${userUuid}`);
    return response.data;
  }

  async getMyApprovalRequests(userUuid: string, options?: { status?: string; limit?: number; offset?: number }): Promise<ApiResponse<{
    requests: any[];
    count: number;
  }>> {
    const response = await this.approvalApi.get(`/my-requests/${userUuid}`, { params: options });
    return response.data;
  }

  async getApprovalStats(userUuid: string): Promise<ApiResponse<{
    pending: number;
    approved: number;
    rejected: number;
    expired: number;
  }>> {
    const response = await this.approvalApi.get(`/stats/${userUuid}`);
    return response.data;
  }

  async approveRequest(requestUuid: string, approverUuid: string, approverName: string): Promise<ApiResponse<any>> {
    const response = await this.approvalApi.post(`/approve/${requestUuid}`, { approverUuid, approverName });
    return response.data;
  }

  async rejectRequest(requestUuid: string, rejecterUuid: string, rejecterName: string, reason?: string): Promise<ApiResponse<any>> {
    const response = await this.approvalApi.post(`/reject/${requestUuid}`, { rejecterUuid, rejecterName, reason });
    return response.data;
  }

  async cancelApprovalRequest(requestUuid: string, cancellerUuid: string): Promise<ApiResponse<any>> {
    const response = await this.approvalApi.post(`/cancel/${requestUuid}`, { cancellerUuid });
    return response.data;
  }

  // Notification Events API
  async getNotifications(userUuid: string, options?: { unreadOnly?: boolean; limit?: number; offset?: number }): Promise<ApiResponse<{
    notifications: any[];
    count: number;
  }>> {
    const response = await this.notificationApi.get(`/user/${userUuid}`, { params: options });
    return response.data;
  }

  async getUnreadNotificationCount(userUuid: string): Promise<ApiResponse<{ count: number }>> {
    const response = await this.notificationApi.get(`/unread-count/${userUuid}`);
    return response.data;
  }

  async markNotificationsRead(userUuid: string, notificationIds: string[]): Promise<ApiResponse<{ updated: number }>> {
    const response = await this.notificationApi.post('/mark-read', { userUuid, notificationIds });
    return response.data;
  }

  // Time-based availability API
  async checkTimeSlotConflicts(data: {
    assigneeUuid: string;
    date: string;
    startTime?: string;
    endTime?: string;
    excludeWpUuid?: string;
  }): Promise<ApiResponse<{
    hasConflicts: boolean;
    isDayBlocked: boolean;
    conflicts: Array<{
      type: 'time_overlap' | 'full_day_task' | 'outside_working_hours';
      wpUuid?: string;
      wpSubject?: string;
      statusName?: string;
      message: string;
      startTime?: string;
      endTime?: string;
      dateSpan?: {
        startDate: string;
        endDate: string;
        isMultiDay: boolean;
      };
    }>;
    freeSlots: Array<{
      start: string;
      end: string;
    }>;
    summary: {
      workingHoursStart: string;
      workingHoursEnd: string;
      totalWorkingHours: number;
      bookedHours: number;
      availableHours: number;
    };
  }>> {
    const response = await this.availabilityApi.post('/check-time-slot-conflicts', data);
    return response.data;
  }

  async fetchUserWorkingHours(userUuid: string): Promise<ApiResponse<{
    workingHours: any;
    workLocation?: string;
    syncedAt?: string;
  }>> {
    const response = await this.availabilityApi.get(`/fetch-working-hours/${userUuid}`);
    return response.data;
  }

  async syncUserWorkingHours(userUuid: string): Promise<ApiResponse<{
    workingHours: any;
  }>> {
    const response = await this.availabilityApi.post(`/fetch-working-hours/${userUuid}`, {});
    return response.data;
  }

  async saveUserWorkingHours(userUuid: string, workingHours: any): Promise<ApiResponse<{ workingHours: any }>> {
    const response = await this.availabilityApi.put(`/working-hours/${userUuid}`, { workingHours });
    return response.data;
  }

  // Attachments API
  async getAttachments(containerType: string, containerId: number): Promise<ApiResponse<any[]>> {
    const response = await this.api.get('/attachments', {
      params: { container_type: containerType, container_id: containerId }
    });
    return response.data;
  }

  async createDriveLink(data: {
    container_type: string;
    container_id: number;
    filename: string;
    attachment_type: 'drive_link' | 'drive_folder';
    external_url: string;
    drive_file_id?: string;
    description?: string;
  }): Promise<ApiResponse<any>> {
    const response = await this.api.post('/attachments', data);
    return response.data;
  }

  async uploadFile(formData: FormData): Promise<ApiResponse<any>> {
    const response = await this.api.post('/attachments/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }

  async deleteAttachment(attachmentUuid: string): Promise<ApiResponse<any>> {
    const response = await this.api.delete(`/attachments/${attachmentUuid}`);
    return response.data;
  }
}

export const openProjectService = new OpenProjectService();
export default openProjectService;
