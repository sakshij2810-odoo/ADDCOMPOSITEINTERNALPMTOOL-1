const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const driveStorageService = require('../../services/googleDriveStorageService');

const UPLOADS_DIR = path.join(__dirname, '../../uploads/attachments');
const isProduction = process.env.NODE_ENV === 'production';

if (!isProduction && !fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

const memoryStorage = multer.memoryStorage();

const uploadDisk = multer({
  storage: diskStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

const uploadMemory = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { container_type, container_id } = req.query;

    if (!container_type || !container_id) {
      return res.status(400).json({
        success: false,
        error: { message: 'container_type and container_id are required' },
      });
    }

    const pool = getPool();
    const result = await pool.query(
      `SELECT 
        a.id,
        a.attachment_uuid,
        a.filename,
        a.filesize,
        a.content_type,
        a.attachment_type,
        a.external_url,
        a.drive_file_id,
        a.storage_path,
        a.description,
        a.created_at,
        COALESCE(u.first_name || ' ' || COALESCE(u.last_name, ''), 'Unknown') as author_name
      FROM op_attachments a
      LEFT JOIN users u ON a.author_uuid = u.user_uuid
      WHERE a.container_type = $1 AND a.container_id = $2
      ORDER BY a.created_at DESC`,
      [container_type, container_id]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching attachments:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch attachments', details: error.message },
    });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      container_type,
      container_id,
      filename,
      attachment_type,
      external_url,
      drive_file_id,
      description,
    } = req.body;

    if (!container_type || !container_id || !filename) {
      return res.status(400).json({
        success: false,
        error: { message: 'container_type, container_id, and filename are required' },
      });
    }

    const pool = getPool();
    const result = await pool.query(
      `INSERT INTO op_attachments (
        container_type,
        container_id,
        filename,
        attachment_type,
        external_url,
        drive_file_id,
        description,
        author_uuid,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      RETURNING *`,
      [
        container_type,
        container_id,
        filename,
        attachment_type || 'file',
        external_url || null,
        drive_file_id || null,
        description || null,
        req.user?.user_uuid || null,
      ]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating attachment:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to create attachment', details: error.message },
    });
  }
});

const handleUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: { message: 'No file uploaded' },
      });
    }

    const { container_type, container_id } = req.body;

    if (!container_type || !container_id) {
      if (req.file.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        success: false,
        error: { message: 'container_type and container_id are required' },
      });
    }

    const pool = getPool();
    let fileData;

    if (driveStorageService.isAvailable() || isProduction) {
      try {
        await driveStorageService.initialize();
        
        if (driveStorageService.isAvailable()) {
          console.log('📤 [ATTACHMENTS] Uploading to Google Drive...');
          
          const driveResult = await driveStorageService.uploadFile(req.file, {
            containerType: container_type,
            containerId: container_id,
          });

          fileData = {
            filename: driveResult.filename,
            filesize: driveResult.size,
            content_type: driveResult.mimeType,
            drive_file_id: driveResult.driveFileId,
            storage_path: driveResult.storagePath,
            external_url: driveResult.webViewLink,
          };
        } else {
          throw new Error('Google Drive not available');
        }
      } catch (driveError) {
        console.error('❌ [ATTACHMENTS] Drive upload failed:', driveError.message);
        
        if (isProduction) {
          return res.status(500).json({
            success: false,
            error: { 
              message: 'File upload not available in production. Please use Google Drive links instead.',
              details: driveError.message 
            },
          });
        }
        
        fileData = {
          filename: req.file.originalname,
          filesize: req.file.size,
          content_type: req.file.mimetype,
          storage_path: req.file.filename,
          drive_file_id: null,
          external_url: null,
        };
      }
    } else {
      fileData = {
        filename: req.file.originalname,
        filesize: req.file.size,
        content_type: req.file.mimetype,
        storage_path: req.file.filename,
        drive_file_id: null,
        external_url: null,
      };
    }

    const result = await pool.query(
      `INSERT INTO op_attachments (
        container_type,
        container_id,
        filename,
        filesize,
        content_type,
        attachment_type,
        storage_path,
        drive_file_id,
        external_url,
        author_uuid,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, 'file', $6, $7, $8, $9, NOW())
      RETURNING *`,
      [
        container_type,
        container_id,
        fileData.filename,
        fileData.filesize,
        fileData.content_type,
        fileData.storage_path,
        fileData.drive_file_id,
        fileData.external_url,
        req.user?.user_uuid || null,
      ]
    );

    console.log(`✅ [ATTACHMENTS] File uploaded: ${fileData.filename}`);

    res.status(201).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {}
    }
    res.status(500).json({
      success: false,
      error: { message: 'Failed to upload file', details: error.message },
    });
  }
};

router.post('/upload', authenticateToken, (req, res, next) => {
  const upload = isProduction ? uploadMemory : uploadDisk;
  upload.single('file')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({
        success: false,
        error: { message: err.message || 'File upload error' },
      });
    }
    handleUpload(req, res);
  });
});

router.delete('/:attachmentUuid', authenticateToken, async (req, res) => {
  try {
    const { attachmentUuid } = req.params;

    const pool = getPool();
    const existing = await pool.query(
      'SELECT * FROM op_attachments WHERE attachment_uuid = $1',
      [attachmentUuid]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Attachment not found' },
      });
    }

    const attachment = existing.rows[0];

    if (attachment.drive_file_id && attachment.attachment_type === 'file') {
      try {
        await driveStorageService.deleteFile(attachment.drive_file_id);
      } catch (e) {
        console.warn('Could not delete from Drive:', e.message);
      }
    }

    if (attachment.storage_path && !attachment.drive_file_id) {
      const filePath = path.join(UPLOADS_DIR, attachment.storage_path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await pool.query(
      'DELETE FROM op_attachments WHERE attachment_uuid = $1',
      [attachmentUuid]
    );

    res.json({
      success: true,
      message: 'Attachment deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting attachment:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to delete attachment', details: error.message },
    });
  }
});

router.get('/download/:attachmentUuid', authenticateToken, async (req, res) => {
  try {
    const { attachmentUuid } = req.params;

    const pool = getPool();
    const result = await pool.query(
      'SELECT * FROM op_attachments WHERE attachment_uuid = $1',
      [attachmentUuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Attachment not found' },
      });
    }

    const attachment = result.rows[0];

    if (attachment.drive_file_id) {
      try {
        const stream = await driveStorageService.getFileStream(attachment.drive_file_id);
        res.setHeader('Content-Type', attachment.content_type || 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${attachment.filename}"`);
        stream.pipe(res);
        
        await pool.query(
          'UPDATE op_attachments SET downloads = COALESCE(downloads, 0) + 1 WHERE attachment_uuid = $1',
          [attachmentUuid]
        );
        return;
      } catch (driveError) {
        console.error('Drive download error:', driveError.message);
        return res.status(500).json({
          success: false,
          error: { message: 'Failed to download from cloud storage' },
        });
      }
    }

    if (!attachment.storage_path) {
      return res.status(400).json({
        success: false,
        error: { message: 'This is not a downloadable file' },
      });
    }

    const filePath = path.join(UPLOADS_DIR, attachment.storage_path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: { message: 'File not found on server' },
      });
    }

    await pool.query(
      'UPDATE op_attachments SET downloads = COALESCE(downloads, 0) + 1 WHERE attachment_uuid = $1',
      [attachmentUuid]
    );

    res.download(filePath, attachment.filename);
  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to download file', details: error.message },
    });
  }
});

router.get('/file/:attachmentUuid', authenticateToken, async (req, res) => {
  try {
    const { attachmentUuid } = req.params;

    const pool = getPool();
    const result = await pool.query(
      'SELECT * FROM op_attachments WHERE attachment_uuid = $1',
      [attachmentUuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Attachment not found' },
      });
    }

    const attachment = result.rows[0];

    if (attachment.drive_file_id) {
      try {
        const stream = await driveStorageService.getFileStream(attachment.drive_file_id);
        res.setHeader('Content-Type', attachment.content_type || 'application/octet-stream');
        res.setHeader('Content-Disposition', `inline; filename="${attachment.filename}"`);
        stream.pipe(res);
        return;
      } catch (driveError) {
        console.error('Drive file view error:', driveError.message);
        return res.status(500).json({
          success: false,
          error: { message: 'Failed to view file from cloud storage' },
        });
      }
    }

    if (!attachment.storage_path) {
      return res.status(400).json({
        success: false,
        error: { message: 'This is not a viewable file' },
      });
    }

    const filePath = path.join(UPLOADS_DIR, attachment.storage_path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: { message: 'File not found on server' },
      });
    }

    res.setHeader('Content-Type', attachment.content_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${attachment.filename}"`);
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error viewing file:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to view file', details: error.message },
    });
  }
});

module.exports = router;
