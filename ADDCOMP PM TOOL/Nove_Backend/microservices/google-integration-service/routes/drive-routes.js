const express = require('express');
const router = express.Router();
const { google } = require('googleapis');
const { createOAuth2ClientWithTokens } = require('../utils/google-auth');

async function getUserTokens(db, user_uuid) {
  const result = await db.query(
    'SELECT access_token, refresh_token, token_type, expiry_date FROM google_oauth_tokens WHERE user_uuid = $1',
    [user_uuid]
  );

  if (result.rows.length === 0) {
    throw new Error('No Google account connected for this user');
  }

  return {
    access_token: result.rows[0].access_token,
    refresh_token: result.rows[0].refresh_token,
    token_type: result.rows[0].token_type,
    expiry_date: result.rows[0].expiry_date
  };
}

router.get('/list-files', async (req, res) => {
  try {
    const { user_uuid, folder_id, page_size, query } = req.query;

    if (!user_uuid) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid is required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    let searchQuery = query || '';
    if (folder_id) {
      searchQuery = `'${folder_id}' in parents${searchQuery ? ` and ${searchQuery}` : ''}`;
    }
    if (!searchQuery.includes('trashed')) {
      searchQuery += (searchQuery ? ' and ' : '') + 'trashed = false';
    }

    const response = await drive.files.list({
      q: searchQuery,
      pageSize: page_size ? parseInt(page_size) : 100,
      fields: 'files(id, name, mimeType, createdTime, modifiedTime, size, webViewLink, iconLink, owners, parents)',
      orderBy: 'modifiedTime desc'
    });

    res.json({
      success: true,
      message: 'Files retrieved successfully',
      data: response.data.files || []
    });
  } catch (error) {
    console.error('❌ Error listing files:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to list files',
      error: error.message
    });
  }
});

router.post('/create-folder', async (req, res) => {
  try {
    const { user_uuid, folder_name, parent_folder_id } = req.body;

    if (!user_uuid || !folder_name) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and folder_name are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    const fileMetadata = {
      name: folder_name,
      mimeType: 'application/vnd.google-apps.folder'
    };

    if (parent_folder_id) {
      fileMetadata.parents = [parent_folder_id];
    }

    const response = await drive.files.create({
      requestBody: fileMetadata,
      fields: 'id, name, mimeType, webViewLink'
    });

    res.json({
      success: true,
      message: 'Folder created successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error creating folder:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create folder',
      error: error.message
    });
  }
});

router.get('/get-file/:file_id', async (req, res) => {
  try {
    const { user_uuid } = req.query;
    const { file_id } = req.params;

    if (!user_uuid || !file_id) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and file_id are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    const response = await drive.files.get({
      fileId: file_id,
      fields: 'id, name, mimeType, createdTime, modifiedTime, size, webViewLink, iconLink, owners, parents, permissions'
    });

    res.json({
      success: true,
      message: 'File details retrieved successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error getting file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get file details',
      error: error.message
    });
  }
});

router.delete('/delete-file/:file_id', async (req, res) => {
  try {
    const { user_uuid } = req.query;
    const { file_id } = req.params;

    if (!user_uuid || !file_id) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and file_id are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    await drive.files.delete({
      fileId: file_id
    });

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete file',
      error: error.message
    });
  }
});

router.post('/share-file', async (req, res) => {
  try {
    const { user_uuid, file_id, email, role, type } = req.body;

    if (!user_uuid || !file_id || !email || !role) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid, file_id, email, and role are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    const response = await drive.permissions.create({
      fileId: file_id,
      requestBody: {
        type: type || 'user',
        role: role,
        emailAddress: email
      },
      sendNotificationEmail: true
    });

    res.json({
      success: true,
      message: 'File shared successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error sharing file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to share file',
      error: error.message
    });
  }
});

router.post('/copy-file', async (req, res) => {
  try {
    const { user_uuid, file_id, new_name, parent_folder_id } = req.body;

    if (!user_uuid || !file_id) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and file_id are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    const requestBody = {};
    if (new_name) requestBody.name = new_name;
    if (parent_folder_id) requestBody.parents = [parent_folder_id];

    const response = await drive.files.copy({
      fileId: file_id,
      requestBody,
      fields: 'id, name, mimeType, webViewLink'
    });

    res.json({
      success: true,
      message: 'File copied successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error copying file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to copy file',
      error: error.message
    });
  }
});

router.post('/move-file', async (req, res) => {
  try {
    const { user_uuid, file_id, new_parent_id } = req.body;

    if (!user_uuid || !file_id || !new_parent_id) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid, file_id, and new_parent_id are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const drive = google.drive({ version: 'v3', auth });

    const file = await drive.files.get({
      fileId: file_id,
      fields: 'parents'
    });

    const previousParents = file.data.parents ? file.data.parents.join(',') : '';

    const response = await drive.files.update({
      fileId: file_id,
      addParents: new_parent_id,
      removeParents: previousParents,
      fields: 'id, name, parents'
    });

    res.json({
      success: true,
      message: 'File moved successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error moving file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to move file',
      error: error.message
    });
  }
});

module.exports = router;
