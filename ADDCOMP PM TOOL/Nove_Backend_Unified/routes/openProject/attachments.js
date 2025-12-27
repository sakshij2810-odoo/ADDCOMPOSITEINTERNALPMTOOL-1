const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOADS_DIR = path.join(__dirname, '../../uploads/attachments');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

const upload = multer({
  storage,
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
        u.first_name || ' ' || COALESCE(u.last_name, '') as author_name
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
      error: { message: 'Failed to fetch attachments' },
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
      error: { message: 'Failed to create attachment' },
    });
  }
});

router.post('/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: { message: 'No file uploaded' },
      });
    }

    const { container_type, container_id } = req.body;

    if (!container_type || !container_id) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        error: { message: 'container_type and container_id are required' },
      });
    }

    const pool = getPool();
    const result = await pool.query(
      `INSERT INTO op_attachments (
        container_type,
        container_id,
        filename,
        filesize,
        content_type,
        attachment_type,
        storage_path,
        author_uuid,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, 'file', $6, $7, NOW())
      RETURNING *`,
      [
        container_type,
        container_id,
        req.file.originalname,
        req.file.size,
        req.file.mimetype,
        req.file.filename,
        req.user?.user_uuid || null,
      ]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    if (req.file?.path) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({
      success: false,
      error: { message: 'Failed to upload file' },
    });
  }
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

    if (attachment.storage_path) {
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
      error: { message: 'Failed to delete attachment' },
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
      error: { message: 'Failed to download file' },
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
      error: { message: 'Failed to view file' },
    });
  }
});

module.exports = router;
