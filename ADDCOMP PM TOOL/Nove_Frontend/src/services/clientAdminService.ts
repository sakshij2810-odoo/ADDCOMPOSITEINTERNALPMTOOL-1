import axios from 'axios';
import { CONFIG } from 'src/config-global';

const API_BASE_URL = `${CONFIG.serverBaseUrl}/api/v1/admin/client-portal`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('jwt_access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

class ClientAdminService {
  async getClients() {
    const response = await axios.get(`${API_BASE_URL}/clients`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  }

  async getClient(clientUuid: string) {
    const response = await axios.get(`${API_BASE_URL}/clients/${clientUuid}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  }

  async createClient(data: {
    email: string;
    password: string;
    company_name?: string;
    contact_name?: string;
    phone?: string;
  }) {
    const response = await axios.post(`${API_BASE_URL}/clients`, data, {
      headers: getAuthHeaders(),
    });
    return response.data;
  }

  async updateClient(clientUuid: string, data: {
    email?: string;
    password?: string;
    company_name?: string;
    contact_name?: string;
    phone?: string;
    is_active?: boolean;
  }) {
    const response = await axios.put(`${API_BASE_URL}/clients/${clientUuid}`, data, {
      headers: getAuthHeaders(),
    });
    return response.data;
  }

  async deleteClient(clientUuid: string) {
    const response = await axios.delete(`${API_BASE_URL}/clients/${clientUuid}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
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
    const response = await axios.post(`${API_BASE_URL}/clients/${clientUuid}/share`, data, {
      headers: getAuthHeaders(),
    });
    return response.data;
  }

  async removeShare(shareUuid: string) {
    const response = await axios.delete(`${API_BASE_URL}/shares/${shareUuid}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  }

  async downloadOfflineHtml(clientUuid: string, filename: string) {
    const response = await axios.get(`${API_BASE_URL}/clients/${clientUuid}/export-html`, {
      headers: getAuthHeaders(),
      responseType: 'blob',
    });
    const url = URL.createObjectURL(new Blob([response.data], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

export const clientAdminService = new ClientAdminService();
export default clientAdminService;
