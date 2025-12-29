const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'nove-client-portal-secret-key';
const JWT_EXPIRES_IN = '24h';

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email and password are required' }
      });
    }

    const pool = getPool();
    const result = await pool.query(
      `SELECT * FROM client_accounts WHERE email = $1 AND is_active = true`,
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid email or password' }
      });
    }

    const client = result.rows[0];
    const isValidPassword = await bcrypt.compare(password, client.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid email or password' }
      });
    }

    await pool.query(
      `UPDATE client_accounts SET last_login = NOW() WHERE id = $1`,
      [client.id]
    );

    await pool.query(
      `INSERT INTO client_activity_log (client_id, action, ip_address, user_agent)
       VALUES ($1, 'login', $2, $3)`,
      [client.id, req.ip, req.get('User-Agent')]
    );

    const token = jwt.sign(
      {
        client_id: client.id,
        client_uuid: client.client_uuid,
        email: client.email,
        company_name: client.company_name,
        type: 'client'
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      data: {
        token,
        client: {
          client_uuid: client.client_uuid,
          email: client.email,
          company_name: client.company_name,
          contact_name: client.contact_name
        }
      }
    });
  } catch (error) {
    console.error('Client login error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Login failed', details: error.message }
    });
  }
});

router.get('/me', authenticateClient, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT client_uuid, email, company_name, contact_name, phone, last_login
       FROM client_accounts WHERE id = $1`,
      [req.client.client_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Client not found' }
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get client profile error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to get profile' }
    });
  }
});

function authenticateClient(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { message: 'No token provided' }
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (decoded.type !== 'client') {
      return res.status(403).json({
        success: false,
        error: { message: 'Invalid token type' }
      });
    }

    req.client = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid or expired token' }
    });
  }
}

module.exports = router;
module.exports.authenticateClient = authenticateClient;
