const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/auth');
const { getPool } = require('../../config/pgPool');

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { project_id, limit = 10 } = req.query;
    const pool = getPool();

    // For now, return basic project lifecycle events until full activity tracking is implemented
    // This provides data-backed activity feed using project metadata
    if (project_id) {
      const query = `
        SELECT 
          'project-created' as activity_uuid,
          'created' as action,
          'Project' as entity_type,
          p.project_uuid as entity_uuid,
          u.first_name || ' ' || COALESCE(u.last_name, '') as user_name,
          p.create_ts as created_at,
          NULL as changes
        FROM op_projects p
        LEFT JOIN users u ON p.created_by = u.user_uuid
        WHERE p.id = $1
        UNION ALL
        SELECT 
          'project-updated-' || generate_series as activity_uuid,
          'updated' as action,
          'Project' as entity_type,
          p.project_uuid as entity_uuid,
          'System' as user_name,
          p.update_ts as created_at,
          NULL as changes
        FROM op_projects p, generate_series(1, 1)
        WHERE p.id = $1 AND p.update_ts != p.create_ts
        ORDER BY created_at DESC
        LIMIT $2
      `;
      
      const result = await pool.query(query, [project_id, limit]);
      
      return res.json({
        success: true,
        data: result.rows,
        message: 'Project activities retrieved successfully (basic lifecycle events)'
      });
    }

    // If no project_id, return empty
    return res.json({
      success: true,
      data: [],
      message: 'No project specified'
    });
  } catch (error) {
    console.error('❌ [ACTIVITIES] Error fetching activities:', error);
    return res.status(500).json({
      success: false,
      error: {
        message: 'Failed to fetch activities',
        details: error.message
      }
    });
  }
});

module.exports = router;
