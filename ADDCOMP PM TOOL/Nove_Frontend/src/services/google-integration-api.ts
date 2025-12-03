import axios from 'axios';

const API_BASE_URL = '/api/v1/google';

export interface GoogleAuthStatus {
  success: boolean;
  data?: {
    connected: boolean;
    userInfo?: {
      email: string;
      name: string;
      picture?: string;
    };
    expiryDate?: number;
    scope?: string;
  };
  message?: string;
}

export interface GoogleAuthUrlResponse {
  success: boolean;
  data?: {
    authUrl: string;
    state: any;
  };
  message?: string;
}

export interface GoogleChatSpace {
  name: string;
  displayName: string;
  spaceType: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime: string };
  end: { dateTime: string;};
  attendees?: Array<{ email: string }>;
  htmlLink: string;
}

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  iconLink?: string;
  createdTime: string;
  modifiedTime: string;
}

class GoogleIntegrationAPI {
  async getAuthStatus(userUuid: string): Promise<GoogleAuthStatus> {
    try {
      const response = await axios.get(`${API_BASE_URL}/status/${userUuid}`);
      return response.data;
    } catch (error: any) {
      console.error('Error getting Google auth status:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to get auth status'
      };
    }
  }

  async generateAuthUrl(userUuid: string, redirectPath?: string): Promise<GoogleAuthUrlResponse> {
    try {
      const response = await axios.get(`${API_BASE_URL}/authorize`, {
        params: { user_uuid: userUuid, redirect_path: redirectPath }
      });
      return response.data;
    } catch (error: any) {
      console.error('Error generating auth URL:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to generate auth URL'
      };
    }
  }

  async disconnectAccount(userUuid: string): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await axios.post(`${API_BASE_URL}/disconnect/${userUuid}`);
      return response.data;
    } catch (error: any) {
      console.error('Error disconnecting Google account:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to disconnect account'
      };
    }
  }

  async listChatSpaces(userUuid: string): Promise<{ success: boolean; data?: GoogleChatSpace[]; message?: string }> {
    try {
      const response = await axios.get(`${API_BASE_URL}/chat/list-spaces`, {
        params: { user_uuid: userUuid }
      });
      return response.data;
    } catch (error: any) {
      console.error('Error listing chat spaces:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to list chat spaces'
      };
    }
  }

  async createChatSpace(userUuid: string, displayName: string, spaceType: 'SPACE' | 'GROUP_CHAT' = 'SPACE'): Promise<{ success: boolean; data?: GoogleChatSpace; message?: string }> {
    try {
      const response = await axios.post(`${API_BASE_URL}/chat/create-space`, {
        user_uuid: userUuid,
        displayName,
        spaceType
      });
      return response.data;
    } catch (error: any) {
      console.error('Error creating chat space:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create chat space'
      };
    }
  }

  async sendChatMessage(userUuid: string, spaceName: string, text: string): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await axios.post(`${API_BASE_URL}/chat/send-message`, {
        user_uuid: userUuid,
        space_name: spaceName,
        text
      });
      return response.data;
    } catch (error: any) {
      console.error('Error sending chat message:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to send message'
      };
    }
  }

  async listCalendarEvents(
    userUuid: string,
    calendarId: string = 'primary',
    timeMin?: string,
    timeMax?: string,
    maxResults: number = 10
  ): Promise<{ success: boolean; data?: GoogleCalendarEvent[]; message?: string }> {
    try {
      const response = await axios.get(`${API_BASE_URL}/calendar/events`, {
        params: { user_uuid: userUuid, calendar_id: calendarId, time_min: timeMin, time_max: timeMax, max_results: maxResults }
      });
      return response.data;
    } catch (error: any) {
      console.error('Error listing calendar events:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to list calendar events'
      };
    }
  }

  async createCalendarEvent(
    userUuid: string,
    eventData: {
      summary: string;
      description?: string;
      start: { dateTime: string; timeZone?: string };
      end: { dateTime: string; timeZone?: string };
      attendees?: Array<{ email: string }>;
    },
    calendarId: string = 'primary'
  ): Promise<{ success: boolean; data?: GoogleCalendarEvent; message?: string }> {
    try {
      const response = await axios.post(`${API_BASE_URL}/calendar/create-event`, {
        user_uuid: userUuid,
        calendar_id: calendarId,
        event: eventData
      });
      return response.data;
    } catch (error: any) {
      console.error('Error creating calendar event:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create calendar event'
      };
    }
  }

  async listDriveFiles(userUuid: string, folderId?: string, pageSize: number = 10): Promise<{ success: boolean; data?: GoogleDriveFile[]; message?: string }> {
    try {
      const response = await axios.get(`${API_BASE_URL}/drive/files`, {
        params: { user_uuid: userUuid, parent_folder_id: folderId, page_size: pageSize }
      });
      return response.data;
    } catch (error: any) {
      console.error('Error listing Drive files:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to list Drive files'
      };
    }
  }

  async createDriveFolder(userUuid: string, folderName: string, parentFolderId?: string): Promise<{ success: boolean; data?: GoogleDriveFile; message?: string }> {
    try {
      const response = await axios.post(`${API_BASE_URL}/drive/create-folder`, {
        user_uuid: userUuid,
        folder_name: folderName,
        parent_folder_id: parentFolderId
      });
      return response.data;
    } catch (error: any) {
      console.error('Error creating Drive folder:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create Drive folder'
      };
    }
  }

  async uploadDriveFile(userUuid: string, file: File, folderId?: string): Promise<{ success: boolean; data?: GoogleDriveFile; message?: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_uuid', userUuid);
      if (folderId) {
        formData.append('parent_folder_id', folderId);
      }

      const response = await axios.post(`${API_BASE_URL}/drive/upload-file`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error: any) {
      console.error('Error uploading Drive file:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to upload file'
      };
    }
  }

  async shareDriveFile(userUuid: string, fileId: string, emailAddress: string, role: 'reader' | 'writer' | 'commenter' = 'reader'): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await axios.post(`${API_BASE_URL}/drive/share-file/${fileId}`, {
        user_uuid: userUuid,
        email_address: emailAddress,
        role
      });
      return response.data;
    } catch (error: any) {
      console.error('Error sharing Drive file:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to share file'
      };
    }
  }
}

export const googleIntegrationAPI = new GoogleIntegrationAPI();
