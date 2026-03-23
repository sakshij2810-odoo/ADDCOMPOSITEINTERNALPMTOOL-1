const { getPool } = require('../config/pgPool');
const { runSync } = require('./odooSyncService');

const WEEKLY_MS = 7 * 24 * 60 * 60 * 1000;

class OdooSyncScheduler {
  constructor() {
    this.timer = null;
    this.isRunning = false;
  }

  async start() {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log('🕐 [ODOO SCHEDULER] Started — checking weekly sync config');
    this._schedule();
  }

  stop() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.isRunning = false;
    console.log('🛑 [ODOO SCHEDULER] Stopped');
  }

  reschedule() {
    if (this.timer) clearTimeout(this.timer);
    this._schedule();
  }

  _schedule() {
    this.timer = setInterval(async () => {
      try {
        const pool = getPool();
        const result = await pool.query(
          `SELECT weekly_sync_enabled FROM odoo_sync_config LIMIT 1`
        );
        if (result.rows[0]?.weekly_sync_enabled) {
          console.log('🔄 [ODOO SCHEDULER] Running weekly scheduled sync...');
          await runSync('scheduled');
        }
      } catch (err) {
        console.error('❌ [ODOO SCHEDULER] Scheduled sync failed:', err.message);
      }
    }, WEEKLY_MS);
  }
}

module.exports = new OdooSyncScheduler();
