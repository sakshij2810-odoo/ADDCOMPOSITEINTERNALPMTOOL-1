const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const { getPool } = require('../../config/pgPool');
const config = require('../../config/environment');
const { authenticateToken } = require('../../middleware/auth');

const router = express.Router();

const ADMIN_SECRET = process.env.ADMIN_SECRET;

// ─── Token Generation (no auth required — uses adminSecret) ───────────────────

router.post('/generate-token', async (req, res) => {
  try {
    const {
      secret,
      adminSecret,
      user_uuid,
      email,
      expires_in,
      expiresIn: expiresInAlias,
      role,
    } = req.body;

    const providedSecret = adminSecret || secret;

    if (!providedSecret) {
      return res.status(400).json({ success: false, message: 'adminSecret (or secret) is required' });
    }

    if (!ADMIN_SECRET) {
      return res.status(500).json({ success: false, message: 'ADMIN_SECRET is not configured on the server' });
    }

    if (providedSecret !== ADMIN_SECRET) {
      return res.status(401).json({ success: false, message: 'Invalid admin secret' });
    }

    if (!user_uuid && !email) {
      return res.status(400).json({ success: false, message: 'user_uuid or email is required' });
    }

    const pool = getPool();
    let userResult;
    if (user_uuid) {
      userResult = await pool.query(
        `SELECT user_uuid, email, role_value, first_name, last_name, full_name FROM users WHERE user_uuid = $1`,
        [user_uuid]
      );
    } else {
      userResult = await pool.query(
        `SELECT user_uuid, email, role_value, first_name, last_name, full_name FROM users WHERE email = $1`,
        [email]
      );
    }

    if (userResult.rows.length === 0) {
      const lookup = user_uuid ? `user_uuid: ${user_uuid}` : `email: ${email}`;
      return res.status(404).json({ success: false, message: `No user found with ${lookup}` });
    }

    const user = userResult.rows[0];
    const expiresIn = expiresInAlias || expires_in || config.jwt.expiresIn;

    const token = jwt.sign(
      {
        user_uuid: user.user_uuid,
        email: user.email,
        role_value: role || user.role_value,
      },
      config.jwt.secret,
      { expiresIn }
    );

    return res.json({
      success: true,
      message: `Token generated for ${user.full_name || user.email}`,
      token,
      user: {
        user_uuid: user.user_uuid,
        email: user.email,
        full_name: user.full_name,
        role_value: user.role_value,
      },
      expires_in: expiresIn,
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error generating token:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ─── User Management (Bearer token auth) ─────────────────────────────────────

/**
 * POST /api/v1/admin/users
 * Create a new user. Idempotent — returns 409 with existing UUID if already present.
 * Looks up the email in Google Workspace Directory to populate google_user_id and photo.
 */
router.post('/users', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { email, full_name, job_title, department } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'email is required' });
    }

    const existing = await pool.query(
      'SELECT user_uuid, email, full_name, status FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );
    if (existing.rows.length > 0) {
      const u = existing.rows[0];
      return res.status(409).json({
        success: false,
        message: `User already exists`,
        data: {
          uuid: u.user_uuid,
          email: u.email,
          full_name: u.full_name,
          status: u.status,
        },
      });
    }

    const adminDirectoryService = require('../../services/adminDirectoryService');
    let googleUser = null;
    try {
      googleUser = await adminDirectoryService.getUserByEmail(email);
      if (googleUser) {
        console.log(`✅ [ADMIN] Google Workspace found for ${email}: ${googleUser.googleId}`);
      }
    } catch (dirErr) {
      console.warn(`⚠️ [ADMIN] Google Directory lookup failed for ${email}:`, dirErr.message);
    }

    const resolvedName = full_name || googleUser?.displayName || email.split('@')[0];
    const nameParts = resolvedName.trim().split(' ');
    const first_name = nameParts[0] || '';
    const last_name = nameParts.slice(1).join(' ') || '';

    const user_uuid = randomUUID();
    const user_fact_unique_id = Math.floor(Math.random() * 900000) + 100000;
    const password_hash = await bcrypt.hash(randomUUID(), 12);

    const google_user_id = googleUser?.googleId || null;
    const photo = googleUser?.photoUrl || null;

    const result = await pool.query(
      `INSERT INTO users (
         user_uuid, user_fact_unique_id, email, password_hash, status, role_value,
         first_name, last_name, full_name, job_title, department,
         google_user_id, google_email, photo, create_ts
       ) VALUES ($1, $2, $3, $4, 'ACTIVE', 'EMPLOYEE', $5, $6, $7, $8, $9, $10, $11, $12, NOW())
       RETURNING user_uuid, email, first_name, last_name, full_name, job_title, department, status, photo`,
      [
        user_uuid, user_fact_unique_id, email.toLowerCase(), password_hash,
        first_name, last_name, resolvedName,
        job_title || null, department || null,
        google_user_id, email.toLowerCase(), photo,
      ]
    );

    const created = result.rows[0];
    console.log(`✅ [ADMIN] Created user: ${created.full_name} (${created.user_uuid})`);

    return res.status(201).json({
      success: true,
      data: {
        uuid: created.user_uuid,
        email: created.email,
        full_name: created.full_name,
        job_title: created.job_title,
        department: created.department,
        status: created.status,
        photo: created.photo,
        google_workspace_found: !!googleUser,
      },
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error creating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PATCH /api/v1/admin/users/:uuid
 * Update user fields: full_name, job_title, department, role_value.
 */
router.patch('/users/:uuid', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { uuid } = req.params;
    const { full_name, job_title, department, role_value } = req.body;

    const updates = [];
    const params = [];
    let idx = 1;

    if (full_name !== undefined) {
      updates.push(`full_name = $${idx++}`); params.push(full_name);
      const parts = full_name.trim().split(' ');
      updates.push(`first_name = $${idx++}`); params.push(parts[0] || '');
      updates.push(`last_name = $${idx++}`); params.push(parts.slice(1).join(' ') || '');
    }
    if (job_title !== undefined)  { updates.push(`job_title = $${idx++}`);  params.push(job_title); }
    if (department !== undefined) { updates.push(`department = $${idx++}`); params.push(department); }
    if (role_value !== undefined) { updates.push(`role_value = $${idx++}`); params.push(role_value); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    params.push(uuid);
    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE user_uuid = $${idx}
       RETURNING user_uuid, email, full_name, job_title, department, role_value, status`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User not found: ${uuid}` });
    }

    const u = result.rows[0];
    return res.json({
      success: true,
      data: {
        uuid: u.user_uuid,
        email: u.email,
        full_name: u.full_name,
        job_title: u.job_title,
        department: u.department,
        role_value: u.role_value,
        status: u.status,
      },
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error updating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PATCH /api/v1/admin/users/:uuid/deactivate
 * Set user status to INACTIVE and unassign from open work packages.
 */
router.patch('/users/:uuid/deactivate', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { uuid } = req.params;

    const check = await pool.query('SELECT user_uuid, email, full_name, status FROM users WHERE user_uuid = $1', [uuid]);
    if (check.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User not found: ${uuid}` });
    }

    await pool.query(
      `UPDATE op_work_packages SET assigned_to_uuid = NULL WHERE assigned_to_uuid = $1`,
      [uuid]
    );

    const result = await pool.query(
      `UPDATE users SET status = 'INACTIVE' WHERE user_uuid = $1
       RETURNING user_uuid, email, full_name, job_title, department, role_value, status`,
      [uuid]
    );

    const u = result.rows[0];
    console.log(`✅ [ADMIN] Deactivated user: ${u.full_name} (${u.user_uuid})`);
    return res.json({
      success: true,
      message: `User deactivated and unassigned from all work packages`,
      data: {
        uuid: u.user_uuid,
        email: u.email,
        full_name: u.full_name,
        job_title: u.job_title,
        department: u.department,
        role_value: u.role_value,
        status: u.status,
      },
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error deactivating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PATCH /api/v1/admin/users/:uuid/activate
 * Reactivate a previously deactivated user (e.g. rehire).
 */
router.patch('/users/:uuid/activate', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { uuid } = req.params;

    const result = await pool.query(
      `UPDATE users SET status = 'ACTIVE' WHERE user_uuid = $1
       RETURNING user_uuid, email, full_name, job_title, department, role_value, status`,
      [uuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User not found: ${uuid}` });
    }

    const u = result.rows[0];
    console.log(`✅ [ADMIN] Activated user: ${u.full_name} (${u.user_uuid})`);
    return res.json({
      success: true,
      message: `User reactivated successfully`,
      data: {
        uuid: u.user_uuid,
        email: u.email,
        full_name: u.full_name,
        job_title: u.job_title,
        department: u.department,
        role_value: u.role_value,
        status: u.status,
      },
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error activating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/admin/users
 * List all users (active by default, pass ?status=all for everyone).
 */
router.get('/users', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { status = 'ACTIVE', search } = req.query;

    let query = `SELECT user_uuid, email, full_name, job_title, department, role_value, status, photo, create_ts
                 FROM users`;
    const params = [];
    const conditions = [];

    if (status !== 'all') {
      conditions.push(`status = $${params.length + 1}`);
      params.push(status.toUpperCase());
    }
    if (search) {
      conditions.push(`(LOWER(full_name) LIKE $${params.length + 1} OR LOWER(email) LIKE $${params.length + 1})`);
      params.push(`%${search.toLowerCase()}%`);
    }

    if (conditions.length > 0) query += ` WHERE ${conditions.join(' AND ')}`;
    query += ` ORDER BY full_name ASC`;

    const result = await pool.query(query, params);
    return res.json({
      success: true,
      data: result.rows.map(u => ({
        uuid: u.user_uuid,
        email: u.email,
        full_name: u.full_name,
        job_title: u.job_title,
        department: u.department,
        role_value: u.role_value,
        status: u.status,
        photo: u.photo,
        created_at: u.create_ts,
      })),
      total: result.rows.length,
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error listing users:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/admin/users/:uuid
 * Get a single user by UUID.
 */
router.get('/users/:uuid', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { uuid } = req.params;

    const result = await pool.query(
      `SELECT user_uuid, email, full_name, job_title, department, role_value, status, photo, google_user_id, create_ts
       FROM users WHERE user_uuid = $1`,
      [uuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User not found: ${uuid}` });
    }

    const u = result.rows[0];
    return res.json({
      success: true,
      data: {
        uuid: u.user_uuid,
        email: u.email,
        full_name: u.full_name,
        job_title: u.job_title,
        department: u.department,
        role_value: u.role_value,
        status: u.status,
        photo: u.photo,
        google_user_id: u.google_user_id,
        created_at: u.create_ts,
      },
    });
  } catch (error) {
    console.error('❌ [ADMIN] Error fetching user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
