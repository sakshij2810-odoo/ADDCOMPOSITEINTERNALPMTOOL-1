const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Work Packages endpoint - To be implemented'
  });
});

module.exports = router;
