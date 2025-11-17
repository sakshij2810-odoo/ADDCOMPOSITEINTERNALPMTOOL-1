const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Time Tracking endpoint - To be implemented'
  });
});

module.exports = router;
