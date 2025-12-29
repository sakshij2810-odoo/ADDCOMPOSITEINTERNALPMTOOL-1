import axios from 'axios';

const API_BASE_URL = '/api/v1/client-portal';
const CLIENT_TOKEN_KEY = 'client_portal_token';
const CLIENT_INFO_KEY = 'client_portal_info';

class ClientPortalService {
  private getAuthHeaders() {
    const token = localStorage.getItem(CLIENT_TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async login(email: string, password: string) {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password,
    });

    if (response.data.success) {
      localStorage.setItem(CLIENT_TOKEN_KEY, response.data.data.token);
      localStorage.setItem(CLIENT_INFO_KEY, JSON.stringify(response.data.data.client));
    }

    return response.data;
  }

  logout() {
    localStorage.removeItem(CLIENT_TOKEN_KEY);
    localStorage.removeItem(CLIENT_INFO_KEY);
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem(CLIENT_TOKEN_KEY);
  }

  getClientInfo() {
    const info = localStorage.getItem(CLIENT_INFO_KEY);
    return info ? JSON.parse(info) : null;
  }

  async getProfile() {
    const response = await axios.get(`${API_BASE_URL}/auth/me`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getSharedResources() {
    const response = await axios.get(`${API_BASE_URL}/resources`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getGanttData(shareUuid: string) {
    const response = await axios.get(`${API_BASE_URL}/gantt/${shareUuid}`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }
}

export const clientPortalService = new ClientPortalService();
export default clientPortalService;
