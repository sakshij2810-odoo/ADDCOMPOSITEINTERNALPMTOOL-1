const { getPool } = require('../config/pgPool');
const availabilitySyncService = require('./availabilitySyncService');

class WorkingHoursSyncScheduler {
  constructor() {
    this.syncInterval = null;
    this.isRunning = false;
    this.SYNC_INTERVAL_MS = 4 * 60 * 60 * 1000;
  }

  async start() {
    if (this.isRunning) {
      console.log('⚠️ [WORKING HOURS SCHEDULER] Already running');
      return;
    }

    console.log('🕐 [WORKING HOURS SCHEDULER] Starting periodic working hours sync...');
    console.log(`🕐 [WORKING HOURS SCHEDULER] Sync interval: ${this.SYNC_INTERVAL_MS / 1000 / 60} minutes`);
    
    this.isRunning = true;

    await this.runInitialSync();

    this.syncInterval = setInterval(async () => {
      await this.syncAllUsersWorkingHours();
    }, this.SYNC_INTERVAL_MS);

    console.log('✅ [WORKING HOURS SCHEDULER] Scheduler started successfully');
  }

  stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    this.isRunning = false;
    console.log('🛑 [WORKING HOURS SCHEDULER] Scheduler stopped');
  }

  async runInitialSync() {
    console.log('🔄 [WORKING HOURS SCHEDULER] Running initial sync for new users...');
    try {
      await this.syncNewUsersWorkingHours();
      console.log('✅ [WORKING HOURS SCHEDULER] Initial sync completed');
    } catch (error) {
      console.error('❌ [WORKING HOURS SCHEDULER] Initial sync failed:', error.message);
    }
  }

  async syncNewUsersWorkingHours() {
    const pool = getPool();
    
    try {
      const usersWithoutWorkingHours = await pool.query(`
        SELECT user_uuid, email, google_access_token, google_refresh_token
        FROM users 
        WHERE status = 'ACTIVE'
          AND google_access_token IS NOT NULL
          AND google_refresh_token IS NOT NULL
          AND (working_hours IS NULL OR working_hours = '{}')
        LIMIT 50
      `);

      if (usersWithoutWorkingHours.rows.length === 0) {
        console.log('📋 [WORKING HOURS SCHEDULER] No users need working hours initialization');
        return;
      }

      console.log(`📋 [WORKING HOURS SCHEDULER] Syncing working hours for ${usersWithoutWorkingHours.rows.length} users`);

      for (const user of usersWithoutWorkingHours.rows) {
        try {
          const tokens = {
            access_token: user.google_access_token,
            refresh_token: user.google_refresh_token
          };

          await availabilitySyncService.fetchAndStoreWorkingHours(user.user_uuid, tokens);
          console.log(`✅ [WORKING HOURS SCHEDULER] Synced working hours for: ${user.email}`);
        } catch (userError) {
          console.error(`❌ [WORKING HOURS SCHEDULER] Failed to sync for ${user.email}:`, userError.message);
        }
      }
    } catch (error) {
      console.error('❌ [WORKING HOURS SCHEDULER] Error in syncNewUsersWorkingHours:', error.message);
      throw error;
    }
  }

  async syncAllUsersWorkingHours() {
    const pool = getPool();
    
    console.log('🔄 [WORKING HOURS SCHEDULER] Starting periodic sync for all users...');

    try {
      const activeUsers = await pool.query(`
        SELECT user_uuid, email, google_access_token, google_refresh_token, 
               working_hours, update_ts
        FROM users 
        WHERE status = 'ACTIVE'
          AND google_access_token IS NOT NULL
          AND google_refresh_token IS NOT NULL
        ORDER BY 
          CASE WHEN working_hours IS NULL THEN 0 ELSE 1 END,
          update_ts ASC
        LIMIT 100
      `);

      if (activeUsers.rows.length === 0) {
        console.log('📋 [WORKING HOURS SCHEDULER] No users with Google credentials found');
        return;
      }

      console.log(`📋 [WORKING HOURS SCHEDULER] Processing ${activeUsers.rows.length} users`);

      let successCount = 0;
      let errorCount = 0;

      for (const user of activeUsers.rows) {
        try {
          const tokens = {
            access_token: user.google_access_token,
            refresh_token: user.google_refresh_token
          };

          await availabilitySyncService.fetchAndStoreWorkingHours(user.user_uuid, tokens);
          successCount++;
        } catch (userError) {
          errorCount++;
          console.error(`⚠️ [WORKING HOURS SCHEDULER] Sync failed for ${user.email}:`, userError.message);
        }

        await this.delay(100);
      }

      console.log(`✅ [WORKING HOURS SCHEDULER] Sync complete - Success: ${successCount}, Errors: ${errorCount}`);
    } catch (error) {
      console.error('❌ [WORKING HOURS SCHEDULER] Periodic sync failed:', error.message);
    }
  }

  async syncSingleUser(userUuid) {
    const pool = getPool();
    
    try {
      const userResult = await pool.query(`
        SELECT user_uuid, email, google_access_token, google_refresh_token
        FROM users 
        WHERE user_uuid = $1 
          AND status = 'ACTIVE'
          AND google_access_token IS NOT NULL
      `, [userUuid]);

      if (userResult.rows.length === 0) {
        return { success: false, error: 'User not found or has no Google credentials' };
      }

      const user = userResult.rows[0];
      const tokens = {
        access_token: user.google_access_token,
        refresh_token: user.google_refresh_token
      };

      const workingHours = await availabilitySyncService.fetchAndStoreWorkingHours(userUuid, tokens);
      
      return { success: true, workingHours };
    } catch (error) {
      console.error(`❌ [WORKING HOURS SCHEDULER] Single user sync failed for ${userUuid}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      syncIntervalMinutes: this.SYNC_INTERVAL_MS / 1000 / 60
    };
  }
}

module.exports = new WorkingHoursSyncScheduler();
