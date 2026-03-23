const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');

const projectsRouter = require('./projects');
const workPackagesRouter = require('./workPackages');
const workPackageGroupsRouter = require('./workPackageGroups');
const typesRouter = require('./types');
const statusesRouter = require('./statuses');
const prioritiesRouter = require('./priorities');
const rolesRouter = require('./roles');
const timeTrackingRouter = require('./timeTracking');
const budgetsRouter = require('./budgets');
const teamPlannerRouter = require('./teamPlanner');
const boardsRouter = require('./boards');
const meetingsRouter = require('./meetings');
const newsRouter = require('./news');
const wikiRouter = require('./wiki');
const forumsRouter = require('./forums');
const queriesRouter = require('./queries');
const activitiesRouter = require('./activities');
const attachmentsRouter = require('./attachments');
const importExportRouter = require('./importExport');

router.use('/projects', projectsRouter);
router.use('/', workPackagesRouter);
router.use('/', importExportRouter);
router.use('/work-package-groups', workPackageGroupsRouter);
router.use('/types', typesRouter);
router.use('/statuses', statusesRouter);
router.use('/priorities', prioritiesRouter);
router.use('/roles', rolesRouter);
router.use('/time-tracking', timeTrackingRouter);
router.use('/budgets', budgetsRouter);
router.use('/team-planner', teamPlannerRouter);
router.use('/boards', boardsRouter);
router.use('/meetings', meetingsRouter);
router.use('/news', newsRouter);
router.use('/wiki', wikiRouter);
router.use('/forums', forumsRouter);
router.use('/queries', queriesRouter);
router.use('/activities', activitiesRouter);
router.use('/attachments', attachmentsRouter);

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'OpenProject module is running',
    timestamp: new Date().toISOString()
  });
});

router.post('/users', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { email, full_name, job_title, department } = req.body;

    if (!email || !full_name) {
      return res.status(400).json({ success: false, message: 'email and full_name are required' });
    }

    const existing = await pool.query('SELECT user_uuid FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: `User with email ${email} already exists`,
        data: { uuid: existing.rows[0].user_uuid },
      });
    }

    // Look up user in Google Workspace Directory to get their Google ID and photo
    const adminDirectoryService = require('../../services/adminDirectoryService');
    let googleUser = null;
    try {
      googleUser = await adminDirectoryService.getUserByEmail(email);
      if (googleUser) {
        console.log(`✅ [OPENPROJECT] Found Google Workspace user for ${email}: ${googleUser.googleId}`);
      }
    } catch (dirErr) {
      console.warn(`⚠️ [OPENPROJECT] Google Directory lookup failed for ${email}:`, dirErr.message);
    }

    const nameParts = full_name.trim().split(' ');
    const first_name = nameParts[0] || googleUser?.firstName || '';
    const last_name = nameParts.slice(1).join(' ') || googleUser?.lastName || '';

    const { randomUUID } = require('crypto');
    const bcrypt = require('bcryptjs');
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
        first_name, last_name, full_name, job_title || null, department || null,
        google_user_id, email.toLowerCase(), photo,
      ]
    );

    return res.status(201).json({
      success: true,
      data: {
        uuid: result.rows[0].user_uuid,
        email: result.rows[0].email,
        full_name: result.rows[0].full_name,
        job_title: result.rows[0].job_title,
        department: result.rows[0].department,
        status: result.rows[0].status,
        photo: result.rows[0].photo,
        google_workspace_found: !!googleUser,
      },
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error creating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/users/:uuid', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { uuid } = req.params;
    const { full_name, job_title, department } = req.body;

    const updates = [];
    const params = [];
    let idx = 1;

    if (full_name !== undefined) {
      updates.push(`full_name = $${idx++}`);
      params.push(full_name);
      const nameParts = full_name.trim().split(' ');
      updates.push(`first_name = $${idx++}`);
      params.push(nameParts[0] || '');
      updates.push(`last_name = $${idx++}`);
      params.push(nameParts.slice(1).join(' ') || '');
    }
    if (job_title !== undefined) { updates.push(`job_title = $${idx++}`); params.push(job_title); }
    if (department !== undefined) { updates.push(`department = $${idx++}`); params.push(department); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    params.push(uuid);
    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE user_uuid = $${idx} RETURNING user_uuid, email, full_name, job_title, department, status`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User not found: ${uuid}` });
    }

    return res.json({
      success: true,
      data: {
        uuid: result.rows[0].user_uuid,
        email: result.rows[0].email,
        full_name: result.rows[0].full_name,
        job_title: result.rows[0].job_title,
        department: result.rows[0].department,
        status: result.rows[0].status,
      },
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error updating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/users/:uuid', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const { uuid } = req.params;

    const userCheck = await pool.query('SELECT user_uuid FROM users WHERE user_uuid = $1', [uuid]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User not found: ${uuid}` });
    }

    await pool.query(
      `UPDATE op_work_packages SET assigned_to_uuid = NULL WHERE assigned_to_uuid = $1`,
      [uuid]
    );

    await pool.query(`UPDATE users SET status = 'INACTIVE' WHERE user_uuid = $1`, [uuid]);

    return res.json({ success: true, message: 'User deactivated and unassigned from all open work packages' });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error deactivating user:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/users', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT user_uuid, first_name, last_name, full_name, email, job_title, department, status, photo
       FROM users
       WHERE status = 'ACTIVE'
       ORDER BY full_name ASC`
    );
    return res.json({
      success: true,
      data: result.rows.map(u => ({
        uuid: u.user_uuid,
        name: u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim(),
        email: u.email,
        job_title: u.job_title,
        department: u.department,
        photo: u.photo,
      })),
      total: result.rows.length,
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error fetching users:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
