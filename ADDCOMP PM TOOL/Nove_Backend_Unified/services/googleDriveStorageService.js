const { google } = require('googleapis');
const stream = require('stream');

class GoogleDriveStorageService {
  constructor() {
    this.drive = null;
    this.folderId = null;
    this.sharedDriveId = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      const serviceAccountKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
      const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
      this.sharedDriveId = process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID;

      if (!serviceAccountKey || !serviceAccountEmail) {
        console.warn('⚠️ [DRIVE STORAGE] Missing service account credentials, file uploads will use local storage');
        return;
      }

      if (!this.sharedDriveId) {
        console.warn('⚠️ [DRIVE STORAGE] GOOGLE_DRIVE_SHARED_DRIVE_ID not set - file uploads require a Shared Drive');
        return;
      }

      let privateKey = serviceAccountKey;
      if (serviceAccountKey.startsWith('{')) {
        const parsed = JSON.parse(serviceAccountKey);
        privateKey = parsed.private_key;
      }

      const auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: serviceAccountEmail,
          private_key: privateKey.replace(/\\n/g, '\n'),
        },
        scopes: ['https://www.googleapis.com/auth/drive'],
      });

      this.drive = google.drive({ version: 'v3', auth });
      
      await this.ensureAttachmentsFolder();
      this.initialized = true;
      console.log('✅ [DRIVE STORAGE] Google Drive storage initialized with Shared Drive');
    } catch (error) {
      console.error('❌ [DRIVE STORAGE] Failed to initialize:', error.message);
    }
  }

  async ensureAttachmentsFolder() {
    try {
      const folderName = 'NOVE_Attachments';
      
      const response = await this.drive.files.list({
        q: `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
        corpora: 'drive',
        driveId: this.sharedDriveId,
        includeItemsFromAllDrives: true,
        supportsAllDrives: true,
        fields: 'files(id, name)',
      });

      if (response.data.files && response.data.files.length > 0) {
        this.folderId = response.data.files[0].id;
        console.log(`📁 [DRIVE STORAGE] Using existing folder: ${this.folderId}`);
      } else {
        const folder = await this.drive.files.create({
          requestBody: {
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder',
            parents: [this.sharedDriveId],
          },
          supportsAllDrives: true,
          fields: 'id',
        });
        this.folderId = folder.data.id;
        console.log(`📁 [DRIVE STORAGE] Created new folder: ${this.folderId}`);
      }
    } catch (error) {
      console.error('❌ [DRIVE STORAGE] Error creating folder:', error.message);
      throw error;
    }
  }

  async uploadFile(file, metadata = {}) {
    await this.initialize();
    
    if (!this.drive) {
      throw new Error('Google Drive not initialized. Please configure GOOGLE_DRIVE_SHARED_DRIVE_ID.');
    }

    try {
      const bufferStream = new stream.PassThrough();
      bufferStream.end(file.buffer);

      const uniqueFilename = `${Date.now()}-${file.originalname}`;

      const response = await this.drive.files.create({
        requestBody: {
          name: uniqueFilename,
          parents: [this.folderId],
          description: metadata.description || `Uploaded from NOVE Platform for ${metadata.containerType}:${metadata.containerId}`,
        },
        media: {
          mimeType: file.mimetype,
          body: bufferStream,
        },
        supportsAllDrives: true,
        fields: 'id, name, webViewLink, webContentLink, size, mimeType',
      });

      console.log(`✅ [DRIVE STORAGE] File uploaded: ${response.data.name} (${response.data.id})`);

      return {
        driveFileId: response.data.id,
        filename: file.originalname,
        storagePath: uniqueFilename,
        webViewLink: response.data.webViewLink,
        webContentLink: response.data.webContentLink,
        size: response.data.size || file.size,
        mimeType: response.data.mimeType || file.mimetype,
      };
    } catch (error) {
      console.error('❌ [DRIVE STORAGE] Upload error:', error.message);
      throw error;
    }
  }

  async getFileStream(driveFileId) {
    await this.initialize();
    
    if (!this.drive) {
      throw new Error('Google Drive not initialized');
    }

    try {
      const response = await this.drive.files.get(
        { fileId: driveFileId, alt: 'media', supportsAllDrives: true },
        { responseType: 'stream' }
      );
      return response.data;
    } catch (error) {
      console.error('❌ [DRIVE STORAGE] Download error:', error.message);
      throw error;
    }
  }

  async getFileMetadata(driveFileId) {
    await this.initialize();
    
    if (!this.drive) {
      throw new Error('Google Drive not initialized');
    }

    try {
      const response = await this.drive.files.get({
        fileId: driveFileId,
        supportsAllDrives: true,
        fields: 'id, name, size, mimeType, webViewLink, webContentLink',
      });
      return response.data;
    } catch (error) {
      console.error('❌ [DRIVE STORAGE] Get metadata error:', error.message);
      throw error;
    }
  }

  async deleteFile(driveFileId) {
    await this.initialize();
    
    if (!this.drive) {
      console.warn('⚠️ [DRIVE STORAGE] Drive not initialized, skipping delete');
      return;
    }

    try {
      await this.drive.files.delete({ fileId: driveFileId, supportsAllDrives: true });
      console.log(`✅ [DRIVE STORAGE] File deleted: ${driveFileId}`);
    } catch (error) {
      console.error('❌ [DRIVE STORAGE] Delete error:', error.message);
    }
  }

  isAvailable() {
    return this.initialized && this.drive !== null;
  }
}

const driveStorageService = new GoogleDriveStorageService();

module.exports = driveStorageService;
