const express = require('express');
const jwt = require('jsonwebtoken');
const { getPool } = require('../../config/pgPool');
const config = require('../../config/environment');

const router = express.Router();

const ADMIN_SECRET = process.env.ADMIN_SECRET;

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

module.exports = router;
