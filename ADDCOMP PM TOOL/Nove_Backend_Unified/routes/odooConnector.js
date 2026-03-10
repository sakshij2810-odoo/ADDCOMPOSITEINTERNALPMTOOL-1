const express = require('express');
const router = express.Router();
const { getPool } = require('../config/pgPool');
const { authenticateToken } = require('../middleware/auth');
const { runSync, testConnection } = require('../services/odooSyncService');
const odooSyncScheduler = require('../services/odooSyncScheduler');

router.get('/config', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(`SELECT id, odoo_url, odoo_db, odoo_email, weekly_sync_enabled, last_sync_at, last_synced_odoo_id, created_at FROM odoo_sync_config LIMIT 1`);
    const config = result.rows[0] || null;
    res.json({ success: true, data: config });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

router.post('/config', authenticateToken, async (req, res) => {
  try {
    const { odoo_url, odoo_db, odoo_email, odoo_api_key, weekly_sync_enabled } = req.body;
    if (!odoo_url || !odoo_db || !odoo_email || !odoo_api_key) {
      return res.status(400).json({ success: false, error: { message: 'All fields are required' } });
    }

    const pool = getPool();
    const existing = await pool.query(`SELECT id FROM odoo_sync_config LIMIT 1`);

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE odoo_sync_config SET odoo_url=$1, odoo_db=$2, odoo_email=$3, odoo_api_key=$4, weekly_sync_enabled=$5, updated_at=NOW() WHERE id=$6`,
        [odoo_url.trim(), odoo_db.trim(), odoo_email.trim(), odoo_api_key.trim(), weekly_sync_enabled || false, existing.rows[0].id]
      );
    } else {
      await pool.query(
        `INSERT INTO odoo_sync_config (odoo_url, odoo_db, odoo_email, odoo_api_key, weekly_sync_enabled) VALUES ($1,$2,$3,$4,$5)`,
        [odoo_url.trim(), odoo_db.trim(), odoo_email.trim(), odoo_api_key.trim(), weekly_sync_enabled || false]
      );
    }

    odooSyncScheduler.reschedule();
    res.json({ success: true, message: 'Configuration saved' });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

router.post('/test-connection', authenticateToken, async (req, res) => {
  try {
    const { odoo_url, odoo_db, odoo_email, odoo_api_key } = req.body;
    if (!odoo_url || !odoo_db || !odoo_email || !odoo_api_key) {
      return res.status(400).json({ success: false, error: { message: 'All fields are required to test connection' } });
    }

    const result = await testConnection(odoo_url.trim(), odoo_db.trim(), odoo_email.trim(), odoo_api_key.trim());
    res.json({
      success: true,
      data: {
        uid: result.uid,
        server_version: result.version?.server_version || result.version?.server_serie || 'Connected',
      },
    });
  } catch (err) {
    res.status(400).json({ success: false, error: { message: err.message } });
  }
});

router.post('/sync', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();

    const configCheck = await pool.query(`SELECT id FROM odoo_sync_config LIMIT 1`);
    if (configCheck.rows.length === 0) {
      return res.status(400).json({ success: false, error: { message: 'Odoo connector is not configured yet.' } });
    }

    const running = await pool.query(
      `SELECT id FROM odoo_sync_log WHERE status = 'running' AND started_at > NOW() - INTERVAL '30 minutes' LIMIT 1`
    );
    if (running.rows.length > 0) {
      return res.status(409).json({ success: false, error: { message: 'A sync is already in progress. Check sync history for status.' } });
    }

    res.status(202).json({ success: true, data: { message: 'Sync started in background', status: 'running' } });

    runSync('manual').catch(err => {
      console.error('❌ [ODOO SYNC] Background sync failed:', err.message);
    });
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: { message: err.message } });
    }
  }
});

router.post('/reset-cursor', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();

    const deleted = await pool.query(
      `DELETE FROM op_projects WHERE odoo_id IS NOT NULL RETURNING id, name`
    );

    await pool.query(
      `UPDATE odoo_sync_config SET last_synced_odoo_id = 0, last_sync_at = NULL, updated_at = NOW()`
    );

    res.json({
      success: true,
      message: `Sync reset — deleted ${deleted.rowCount} previously synced project(s). Next sync will re-import all projects from Odoo.`,
      data: { deletedCount: deleted.rowCount },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

router.get('/logs', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT id, sync_type, status, projects_fetched, projects_created, projects_skipped,
              tasks_fetched, tasks_created, tasks_updated,
              error_message, details, started_at, completed_at
       FROM odoo_sync_log ORDER BY started_at DESC LIMIT 50`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

module.exports = router;
