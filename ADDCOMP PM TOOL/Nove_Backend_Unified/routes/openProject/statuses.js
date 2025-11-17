const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
  const pool = getPool();
  
  try {
    const result = await pool.query(`
      SELECT * FROM op_statuses
      ORDER BY position ASC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching statuses:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
