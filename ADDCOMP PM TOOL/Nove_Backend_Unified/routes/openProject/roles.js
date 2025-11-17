const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/database');

router.get('/', async (req, res) => {
  console.log('📋 [OPENPROJECT] GET /api/v1/openproject/roles');

  try {
    const pool = getPool();

    const result = await pool.query(`
      SELECT 
        id,
        name,
        description,
        permissions,
        is_system,
        created_at,
        updated_at
      FROM op_roles
      WHERE is_system = true OR created_at IS NOT NULL
      ORDER BY 
        CASE 
          WHEN name = 'Project Admin' THEN 1
          WHEN name = 'Member' THEN 2
          WHEN name = 'Reader' THEN 3
          ELSE 4
        END,
        name
    `);

    console.log(`📋 [OPENPROJECT] Found ${result.rows.length} roles`);

    res.json({
      success: true,
      message: 'Roles retrieved successfully',
      data: result.rows
    });

  } catch (error) {
    console.error('📋 [OPENPROJECT] Error fetching roles:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch roles'
      }
    });
  }
});

module.exports = router;
