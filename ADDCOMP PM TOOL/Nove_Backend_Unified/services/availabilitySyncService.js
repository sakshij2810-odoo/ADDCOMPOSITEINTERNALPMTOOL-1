const { google } = require('googleapis');
const { getPool } = require('../config/pgPool');
const { createOAuth2ClientWithTokens, refreshAccessToken } = require('../utils/google-auth');
const GoogleCalendarService = require('./googleCalendarService');

const DEFAULT_OOO_KEYWORDS = [
  'Out of Office', 'OOO', 'Vacation', 'Leave', 'Time Off', 
  'Sick', 'Holiday', 'PTO', 'Away', 'Unavailable', 'Off',
  'Annual Leave', 'Personal Day', 'Day Off'
];

class AvailabilitySyncService {
  constructor() {
    this.pool = null;
  }

  getPool() {
    if (!this.pool) {
      this.pool = getPool();
    }
    return this.pool;
  }

  async getUserCalendarSettings(userUuid) {
    const pool = this.getPool();
    const result = await pool.query(
      'SELECT * FROM op_user_calendar_settings WHERE user_uuid = $1',
      [userUuid]
    );
    return result.rows[0] || null;
  }

  async createOrUpdateUserCalendarSettings(userUuid, settings) {
    const pool = this.getPool();
    const result = await pool.query(`
      INSERT INTO op_user_calendar_settings (
        user_uuid, google_calendar_sync_enabled, sync_primary_calendar,
        calendars_to_sync, out_of_office_keywords, default_country_code,
        working_days, working_hours_start, working_hours_end, timezone
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (user_uuid) DO UPDATE SET
        google_calendar_sync_enabled = EXCLUDED.google_calendar_sync_enabled,
        sync_primary_calendar = EXCLUDED.sync_primary_calendar,
        calendars_to_sync = EXCLUDED.calendars_to_sync,
        out_of_office_keywords = EXCLUDED.out_of_office_keywords,
        default_country_code = EXCLUDED.default_country_code,
        working_days = EXCLUDED.working_days,
        working_hours_start = EXCLUDED.working_hours_start,
        working_hours_end = EXCLUDED.working_hours_end,
        timezone = EXCLUDED.timezone,
        updated_at = NOW()
      RETURNING *
    `, [
      userUuid,
      settings.google_calendar_sync_enabled ?? false,
      settings.sync_primary_calendar ?? true,
      JSON.stringify(settings.calendars_to_sync || []),
      JSON.stringify(settings.out_of_office_keywords || DEFAULT_OOO_KEYWORDS),
      settings.default_country_code || 'FI',
      JSON.stringify(settings.working_days || [1, 2, 3, 4, 5]),
      settings.working_hours_start || '09:00',
      settings.working_hours_end || '17:00',
      settings.timezone || 'Europe/Helsinki'
    ]);
    return result.rows[0];
  }

  parseEventType(event, oooKeywords = DEFAULT_OOO_KEYWORDS) {
    const summary = (event.summary || '').toLowerCase();
    const description = (event.description || '').toLowerCase();
    const combined = `${summary} ${description}`;

    if (event.eventType === 'outOfOffice') {
      return 'out_of_office';
    }

    for (const keyword of oooKeywords) {
      const lowerKeyword = keyword.toLowerCase();
      if (combined.includes(lowerKeyword)) {
        if (lowerKeyword.includes('sick')) return 'sick_leave';
        if (lowerKeyword.includes('vacation') || lowerKeyword.includes('annual')) return 'vacation';
        if (lowerKeyword.includes('leave') || lowerKeyword.includes('time off') || lowerKeyword.includes('pto')) return 'time_off';
        if (lowerKeyword.includes('holiday')) return 'vacation';
        return 'out_of_office';
      }
    }

    if (event.transparency === 'transparent') {
      return null;
    }

    return 'meeting';
  }

  parseEventDateTime(event) {
    let startAt, endAt, isAllDay = false;

    if (event.start?.date) {
      startAt = new Date(event.start.date);
      startAt.setHours(0, 0, 0, 0);
      isAllDay = true;
    } else if (event.start?.dateTime) {
      startAt = new Date(event.start.dateTime);
    }

    if (event.end?.date) {
      endAt = new Date(event.end.date);
      endAt.setHours(23, 59, 59, 999);
      isAllDay = true;
    } else if (event.end?.dateTime) {
      endAt = new Date(event.end.dateTime);
    }

    return { startAt, endAt, isAllDay };
  }

  async syncUserCalendarEvents(userUuid, tokens, options = {}) {
    const pool = this.getPool();
    console.log(`📅 [AVAILABILITY SYNC] Starting sync for user: ${userUuid}`);

    try {
      let currentTokens = tokens;
      if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
        console.log('🔄 [AVAILABILITY SYNC] Refreshing expired access token');
        currentTokens = await refreshAccessToken(tokens.refresh_token);
      }

      const auth = createOAuth2ClientWithTokens(currentTokens);
      const calendarService = new GoogleCalendarService(auth);

      const settings = await this.getUserCalendarSettings(userUuid);
      const oooKeywords = settings?.out_of_office_keywords || DEFAULT_OOO_KEYWORDS;

      const timeMin = options.timeMin || new Date();
      const timeMax = options.timeMax || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

      const calendarId = 'primary';
      const syncTokenRecord = await this.getSyncToken(userUuid, calendarId);

      let eventOptions = {
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        singleEvents: true,
        maxResults: 250
      };

      if (syncTokenRecord?.sync_token && options.useIncremental) {
        eventOptions = { syncToken: syncTokenRecord.sync_token };
      }

      const { events, nextSyncToken } = await calendarService.listEvents(calendarId, eventOptions);
      console.log(`📅 [AVAILABILITY SYNC] Found ${events.length} events`);

      let syncedCount = 0;
      let deletedCount = 0;

      for (const event of events) {
        if (event.status === 'cancelled') {
          if (event.id) {
            await this.deleteAvailabilityWindow(userUuid, event.id);
            deletedCount++;
          }
          continue;
        }

        const eventType = this.parseEventType(event, oooKeywords);
        
        if (!eventType) {
          continue;
        }

        const { startAt, endAt, isAllDay } = this.parseEventDateTime(event);

        if (!startAt || !endAt) {
          continue;
        }

        await this.upsertAvailabilityWindow({
          userUuid,
          source: 'google_calendar',
          startAt,
          endAt,
          eventType,
          title: event.summary || 'Calendar Event',
          description: event.description,
          googleEventId: event.id,
          googleCalendarId: calendarId,
          isAllDay,
          isRecurring: !!event.recurringEventId,
          recurrenceRule: event.recurrence?.[0]
        });
        syncedCount++;
      }

      if (nextSyncToken) {
        await this.saveSyncToken(userUuid, calendarId, nextSyncToken);
      }

      console.log(`✅ [AVAILABILITY SYNC] Synced ${syncedCount} events, deleted ${deletedCount} for user: ${userUuid}`);

      return {
        success: true,
        syncedCount,
        deletedCount,
        totalEvents: events.length
      };

    } catch (error) {
      console.error(`❌ [AVAILABILITY SYNC] Error syncing calendar:`, error.message);
      throw error;
    }
  }

  async upsertAvailabilityWindow(window) {
    const pool = this.getPool();
    
    if (window.googleEventId) {
      const existing = await pool.query(
        'SELECT id FROM op_availability_windows WHERE google_event_id = $1',
        [window.googleEventId]
      );

      if (existing.rows.length > 0) {
        const result = await pool.query(`
          UPDATE op_availability_windows SET
            start_at = $2, end_at = $3, event_type = $4,
            title = $5, description = $6, is_all_day = $7,
            is_recurring = $8, recurrence_rule = $9, updated_at = NOW()
          WHERE google_event_id = $1
          RETURNING *
        `, [
          window.googleEventId,
          window.startAt,
          window.endAt,
          window.eventType,
          window.title,
          window.description,
          window.isAllDay || false,
          window.isRecurring || false,
          window.recurrenceRule
        ]);
        return result.rows[0];
      }
    }

    const result = await pool.query(`
      INSERT INTO op_availability_windows (
        user_uuid, source, start_at, end_at, event_type,
        title, description, google_event_id, google_calendar_id,
        is_all_day, is_recurring, recurrence_rule
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      window.userUuid,
      window.source,
      window.startAt,
      window.endAt,
      window.eventType,
      window.title,
      window.description,
      window.googleEventId,
      window.googleCalendarId,
      window.isAllDay || false,
      window.isRecurring || false,
      window.recurrenceRule
    ]);

    return result.rows[0];
  }

  async deleteAvailabilityWindow(userUuid, googleEventId) {
    const pool = this.getPool();
    await pool.query(
      'DELETE FROM op_availability_windows WHERE user_uuid = $1 AND google_event_id = $2',
      [userUuid, googleEventId]
    );
  }

  async getSyncToken(userUuid, calendarId) {
    const pool = this.getPool();
    const result = await pool.query(
      'SELECT * FROM op_calendar_sync_tokens WHERE user_uuid = $1 AND calendar_id = $2',
      [userUuid, calendarId]
    );
    return result.rows[0];
  }

  async saveSyncToken(userUuid, calendarId, syncToken) {
    const pool = this.getPool();
    await pool.query(`
      INSERT INTO op_calendar_sync_tokens (user_uuid, calendar_id, sync_token, last_sync_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (user_uuid, calendar_id) DO UPDATE SET
        sync_token = EXCLUDED.sync_token,
        last_sync_at = NOW(),
        updated_at = NOW()
    `, [userUuid, calendarId, syncToken]);
  }

  async getUserAvailability(userUuid, startDate, endDate) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      SELECT * FROM op_availability_windows
      WHERE user_uuid = $1
        AND start_at <= $3
        AND end_at >= $2
      ORDER BY start_at ASC
    `, [userUuid, startDate, endDate]);

    return result.rows;
  }

  async isUserAvailable(userUuid, date) {
    const pool = this.getPool();
    const settings = await this.getUserCalendarSettings(userUuid);
    
    const checkDate = new Date(date);
    const dayOfWeek = checkDate.getDay() === 0 ? 7 : checkDate.getDay();

    const workingDays = settings?.working_days || [1, 2, 3, 4, 5];
    if (!workingDays.includes(dayOfWeek)) {
      return {
        available: false,
        reason: 'weekend',
        details: { dayOfWeek, workingDays }
      };
    }

    const countryCode = settings?.default_country_code || 'FI';
    const holidayResult = await pool.query(`
      SELECT * FROM op_public_holidays
      WHERE holiday_date = $1::date
        AND country_code = $2
      LIMIT 1
    `, [checkDate, countryCode]);

    if (holidayResult.rows.length > 0) {
      return {
        available: false,
        reason: 'holiday',
        details: holidayResult.rows[0]
      };
    }

    const dayStart = new Date(checkDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(checkDate);
    dayEnd.setHours(23, 59, 59, 999);

    const unavailabilityResult = await pool.query(`
      SELECT * FROM op_availability_windows
      WHERE user_uuid = $1
        AND start_at <= $3
        AND end_at >= $2
        AND event_type IN ('out_of_office', 'time_off', 'sick_leave', 'vacation')
      ORDER BY start_at ASC
      LIMIT 1
    `, [userUuid, dayStart, dayEnd]);

    if (unavailabilityResult.rows.length > 0) {
      return {
        available: false,
        reason: 'leave',
        details: unavailabilityResult.rows[0]
      };
    }

    return {
      available: true,
      reason: null,
      details: null
    };
  }

  async checkAssignmentConflicts(assigneeUuid, workPackageStartDate, workPackageDueDate, excludeWpUuid = null) {
    const conflicts = [];
    const pool = this.getPool();
    const settings = await this.getUserCalendarSettings(assigneeUuid);

    const startDate = new Date(workPackageStartDate || workPackageDueDate);
    const endDate = new Date(workPackageDueDate || workPackageStartDate);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const currentDate = new Date(d);
      const dayOfWeek = currentDate.getDay() === 0 ? 7 : currentDate.getDay();
      
      const workingDays = settings?.working_days || [1, 2, 3, 4, 5];
      if (!workingDays.includes(dayOfWeek)) {
        conflicts.push({
          type: 'weekend',
          date: currentDate.toISOString().split('T')[0],
          message: `${currentDate.toDateString()} is not a working day`
        });
      }
    }

    const countryCode = settings?.default_country_code || 'FI';
    const holidayResult = await pool.query(`
      SELECT * FROM op_public_holidays
      WHERE holiday_date >= $1::date
        AND holiday_date <= $2::date
        AND country_code = $3
    `, [startDate, endDate, countryCode]);

    for (const holiday of holidayResult.rows) {
      const holidayDateStr = holiday.holiday_date instanceof Date 
        ? holiday.holiday_date.toISOString().split('T')[0]
        : String(holiday.holiday_date).split('T')[0];
      conflicts.push({
        type: 'holiday',
        date: holidayDateStr,
        message: `${holiday.name} (${holidayDateStr})`,
        details: holiday
      });
    }

    const leaveResult = await pool.query(`
      SELECT * FROM op_availability_windows
      WHERE user_uuid = $1
        AND start_at <= $3
        AND end_at >= $2
        AND event_type IN ('out_of_office', 'time_off', 'sick_leave', 'vacation')
    `, [assigneeUuid, startDate, endDate]);

    for (const leave of leaveResult.rows) {
      const leaveStartStr = leave.start_at instanceof Date 
        ? leave.start_at.toISOString().split('T')[0]
        : String(leave.start_at).split('T')[0];
      const leaveEndStr = leave.end_at instanceof Date 
        ? leave.end_at.toISOString().split('T')[0]
        : String(leave.end_at).split('T')[0];
      conflicts.push({
        type: 'leave',
        date: leaveStartStr,
        startAt: leaveStartStr,
        endAt: leaveEndStr,
        eventType: leave.event_type,
        message: `${leave.title || 'Time off'} (${leaveStartStr} to ${leaveEndStr})`,
        details: leave
      });
    }

    // Check for overlapping tasks already assigned to this user
    // Exclude the work package being moved/rescheduled to avoid self-conflicts
    let overlappingTasksQuery = `
      SELECT wp.wp_uuid, wp.subject, wp.start_date, wp.due_date, 
             p.name as project_name, s.name as status_name
      FROM op_work_packages wp
      LEFT JOIN op_projects p ON wp.project_id = p.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
        AND wp.start_date IS NOT NULL
        AND wp.due_date IS NOT NULL
        AND wp.start_date <= $3::date
        AND wp.due_date >= $2::date
        AND s.is_closed = false
    `;
    const queryParams = [assigneeUuid, startDate, endDate];
    
    if (excludeWpUuid) {
      overlappingTasksQuery += ` AND wp.wp_uuid != $4`;
      queryParams.push(excludeWpUuid);
    }
    
    overlappingTasksQuery += ` ORDER BY wp.start_date ASC`;
    
    const overlappingTasksResult = await pool.query(overlappingTasksQuery, queryParams);

    for (const task of overlappingTasksResult.rows) {
      const taskStartStr = task.start_date instanceof Date 
        ? task.start_date.toISOString().split('T')[0]
        : String(task.start_date).split('T')[0];
      const taskDueStr = task.due_date instanceof Date 
        ? task.due_date.toISOString().split('T')[0]
        : String(task.due_date).split('T')[0];
      conflicts.push({
        type: 'existing_task',
        date: taskStartStr,
        wpUuid: task.wp_uuid,
        subject: task.subject,
        startDate: taskStartStr,
        dueDate: taskDueStr,
        projectName: task.project_name,
        statusName: task.status_name,
        message: `Already assigned to "${task.subject}" (${taskStartStr} to ${taskDueStr})`
      });
    }

    return conflicts;
  }

  async createManualAvailabilityWindow(userUuid, window) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      INSERT INTO op_availability_windows (
        user_uuid, source, start_at, end_at, event_type,
        title, description, is_all_day
      ) VALUES ($1, 'manual', $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      userUuid,
      window.startAt,
      window.endAt,
      window.eventType || 'time_off',
      window.title || 'Time Off',
      window.description,
      window.isAllDay || false
    ]);

    return result.rows[0];
  }

  async deleteManualAvailabilityWindow(userUuid, availabilityUuid) {
    const pool = this.getPool();
    const result = await pool.query(
      'DELETE FROM op_availability_windows WHERE user_uuid = $1 AND availability_uuid = $2 AND source = $3 RETURNING *',
      [userUuid, availabilityUuid, 'manual']
    );
    return result.rows[0];
  }
}

module.exports = new AvailabilitySyncService();
