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
