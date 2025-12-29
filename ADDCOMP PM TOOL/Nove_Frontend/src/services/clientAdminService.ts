import { openProjectService } from 'src/views/application/openProject/services/openProjectService';

const API_BASE_URL = '/api/v1/admin/client-portal';

class ClientAdminService {
  async getClients() {
    const response = await openProjectService.request('get', `${API_BASE_URL}/clients`);
    return response;
  }

  async getClient(clientUuid: string) {
    const response = await openProjectService.request('get', `${API_BASE_URL}/clients/${clientUuid}`);
    return response;
  }

  async createClient(data: {
    email: string;
    password: string;
    company_name?: string;
    contact_name?: string;
    phone?: string;
  }) {
    const response = await openProjectService.request('post', `${API_BASE_URL}/clients`, data);
    return response;
  }

  async updateClient(clientUuid: string, data: {
    email?: string;
    password?: string;
    company_name?: string;
    contact_name?: string;
    phone?: string;
    is_active?: boolean;
  }) {
    const response = await openProjectService.request('put', `${API_BASE_URL}/clients/${clientUuid}`, data);
    return response;
  }

  async deleteClient(clientUuid: string) {
    const response = await openProjectService.request('delete', `${API_BASE_URL}/clients/${clientUuid}`);
    return response;
  }

  async shareResource(clientUuid: string, data: {
    resource_type: 'project' | 'work_package_group' | 'work_package';
    resource_id: number;
    resource_uuid?: string;
    view_type?: string;
    show_progress?: boolean;
    show_dates?: boolean;
    show_milestones?: boolean;
    show_task_names?: boolean;
    show_assignees?: boolean;
    show_subtasks?: boolean;
    display_name?: string;
    expires_at?: string;
  }) {
    const response = await openProjectService.request('post', `${API_BASE_URL}/clients/${clientUuid}/share`, data);
    return response;
  }

  async removeShare(shareUuid: string) {
    const response = await openProjectService.request('delete', `${API_BASE_URL}/shares/${shareUuid}`);
    return response;
  }
}

export const clientAdminService = new ClientAdminService();
export default clientAdminService;
