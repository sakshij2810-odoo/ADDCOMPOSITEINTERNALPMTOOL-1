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

  /**
   * Check for time-based task conflicts
   * Detects overlapping time slots on the same date for a given assignee
   * @param {string} assigneeUuid - The user to check
   * @param {string} taskDate - The date of the task (YYYY-MM-DD)
   * @param {string} startTime - Start time (HH:MM format)
   * @param {string} endTime - End time (HH:MM format)
   * @param {string} excludeWpUuid - Optional work package to exclude (for editing)
   * @returns {object} - Conflict info including overlapping tasks and free slots
   */
  async checkTimeSlotConflicts(assigneeUuid, taskDate, startTime, endTime, excludeWpUuid = null) {
    const pool = this.getPool();
    const conflicts = [];
    
    // Get user's working hours settings
    const settings = await this.getUserCalendarSettings(assigneeUuid);
    const workingHoursStart = settings?.working_hours_start || '09:00';
    const workingHoursEnd = settings?.working_hours_end || '17:00';
    
    // Also try to get working hours from the users table (synced from Google)
    const userResult = await pool.query(
      'SELECT working_hours, work_location FROM users WHERE user_uuid = $1',
      [assigneeUuid]
    );
    const userWorkingHours = userResult.rows[0]?.working_hours;
    
    // Determine effective working hours for the day of the week
    const checkDate = new Date(taskDate);
    const dayOfWeek = checkDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[dayOfWeek];
    
    let effectiveWorkStart = workingHoursStart;
    let effectiveWorkEnd = workingHoursEnd;
    
    if (userWorkingHours && userWorkingHours[dayName]) {
      effectiveWorkStart = userWorkingHours[dayName].start || workingHoursStart;
      effectiveWorkEnd = userWorkingHours[dayName].end || workingHoursEnd;
    }
    
    // Check if requested time is outside working hours
    if (startTime < effectiveWorkStart || endTime > effectiveWorkEnd) {
      conflicts.push({
        type: 'outside_working_hours',
        message: `Requested time (${startTime} - ${endTime}) is outside working hours (${effectiveWorkStart} - ${effectiveWorkEnd})`,
        workingHours: { start: effectiveWorkStart, end: effectiveWorkEnd }
      });
    }
    
    // Find all tasks assigned to this user on this specific date with time slots
    let overlappingQuery = `
      SELECT wp.wp_uuid, wp.subject, wp.start_date, wp.due_date, 
             wp.start_time, wp.end_time, wp.estimated_hours,
             p.name as project_name, s.name as status_name
      FROM op_work_packages wp
      LEFT JOIN op_projects p ON wp.project_id = p.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
        AND (
          (wp.start_date = $2::date)
          OR (wp.start_date <= $2::date AND wp.due_date >= $2::date)
        )
        AND s.is_closed = false
    `;
    const queryParams = [assigneeUuid, taskDate];
    
    if (excludeWpUuid) {
      overlappingQuery += ` AND wp.wp_uuid != $3`;
      queryParams.push(excludeWpUuid);
    }
    
    overlappingQuery += ` ORDER BY wp.start_time ASC NULLS LAST`;
    
    const overlappingResult = await pool.query(overlappingQuery, queryParams);
    const existingTasks = overlappingResult.rows;
    
    // Check for time overlaps
    for (const task of existingTasks) {
      if (task.start_time && task.end_time) {
        const taskStart = task.start_time.substring(0, 5); // HH:MM
        const taskEnd = task.end_time.substring(0, 5);
        
        // Check if times overlap: (startA < endB) AND (endA > startB)
        if (startTime < taskEnd && endTime > taskStart) {
          conflicts.push({
            type: 'time_overlap',
            wpUuid: task.wp_uuid,
            subject: task.subject,
            startTime: taskStart,
            endTime: taskEnd,
            projectName: task.project_name,
            statusName: task.status_name,
            message: `Time overlaps with "${task.subject}" (${taskStart} - ${taskEnd})`
          });
        }
      } else {
        // Task has no time slot - treat as full-day busy period (blocking)
        // This prevents double-booking when existing tasks don't have specific times
        // Include date span info for multi-day tasks so clients know which days are blocked
        // Handle both Date objects and string dates from PostgreSQL
        const formatTaskDate = (date) => {
          if (!date) return null;
          if (date instanceof Date) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          }
          // If it's already a string, extract just the date part
          if (typeof date === 'string') {
            return date.split('T')[0];
          }
          return null;
        };
        
        const taskStartDate = formatTaskDate(task.start_date) || taskDate;
        const taskDueDate = formatTaskDate(task.due_date) || taskStartDate;
        const isMultiDay = taskStartDate !== taskDueDate;
        
        conflicts.push({
          type: 'full_day_task',
          wpUuid: task.wp_uuid,
          subject: task.subject,
          projectName: task.project_name,
          statusName: task.status_name,
          estimatedHours: task.estimated_hours,
          startTime: effectiveWorkStart,
          endTime: effectiveWorkEnd,
          blockedDate: taskDate,
          dateSpan: { start: taskStartDate, end: taskDueDate },
          isMultiDay,
          message: isMultiDay 
            ? `Task "${task.subject}" spans ${taskStartDate} to ${taskDueDate} (blocking full day)`
            : `Task "${task.subject}" is scheduled for the entire day (${effectiveWorkStart} - ${effectiveWorkEnd})`
        });
      }
    }
    
    // Check if any full-day tasks exist (day is fully blocked)
    const hasFullDayTasks = conflicts.some(c => c.type === 'full_day_task');
    const isDayBlocked = hasFullDayTasks;
    
    // Calculate free time slots (empty if day is fully blocked)
    let freeSlots = [];
    if (!isDayBlocked) {
      freeSlots = this.calculateFreeSlots(
        existingTasks.filter(t => t.start_time && t.end_time),
        effectiveWorkStart,
        effectiveWorkEnd
      );
    }
    
    // Calculate total hours already scheduled for this day
    let totalScheduledHours = 0;
    for (const task of existingTasks) {
      if (task.start_time && task.end_time) {
        const [sh, sm] = task.start_time.split(':').map(Number);
        const [eh, em] = task.end_time.split(':').map(Number);
        totalScheduledHours += (eh + em/60) - (sh + sm/60);
      } else {
        // Full-day tasks without time slots consume the entire working day
        const [workStartH, workStartM] = effectiveWorkStart.split(':').map(Number);
        const [workEndH, workEndM] = effectiveWorkEnd.split(':').map(Number);
        totalScheduledHours += (workEndH + workEndM/60) - (workStartH + workStartM/60);
      }
    }
    
    // Calculate requested duration
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const requestedDuration = (endH + endM/60) - (startH + startM/60);
    
    // Calculate available hours in working day
    const [workStartH, workStartM] = effectiveWorkStart.split(':').map(Number);
    const [workEndH, workEndM] = effectiveWorkEnd.split(':').map(Number);
    const totalWorkingHours = (workEndH + workEndM/60) - (workStartH + workStartM/60);
    const availableHours = isDayBlocked ? 0 : Math.max(0, totalWorkingHours - totalScheduledHours);
    
    return {
      hasConflicts: conflicts.some(c => c.type === 'time_overlap' || c.type === 'full_day_task'),
      isDayBlocked,
      conflicts,
      freeSlots,
      summary: {
        taskDate,
        requestedTime: { start: startTime, end: endTime },
        requestedDuration: requestedDuration.toFixed(2),
        workingHours: { start: effectiveWorkStart, end: effectiveWorkEnd },
        totalWorkingHours: totalWorkingHours.toFixed(2),
        scheduledHours: totalScheduledHours.toFixed(2),
        availableHours: availableHours.toFixed(2),
        existingTaskCount: existingTasks.length
      }
    };
  }
  
  /**
   * Calculate free time slots between existing tasks
   */
  calculateFreeSlots(tasks, workStart, workEnd) {
    const freeSlots = [];
    
    // Sort tasks by start time
    const sortedTasks = tasks.slice().sort((a, b) => {
      return a.start_time.localeCompare(b.start_time);
    });
    
    let currentTime = workStart;
    
    for (const task of sortedTasks) {
      const taskStart = task.start_time.substring(0, 5);
      const taskEnd = task.end_time.substring(0, 5);
      
      // If there's a gap before this task
      if (taskStart > currentTime) {
        const [ch, cm] = currentTime.split(':').map(Number);
        const [sh, sm] = taskStart.split(':').map(Number);
        const duration = (sh + sm/60) - (ch + cm/60);
        
        if (duration >= 0.25) { // At least 15 minutes
          freeSlots.push({
            start: currentTime,
            end: taskStart,
            durationHours: duration.toFixed(2)
          });
        }
      }
      
      // Move current time to end of this task
      if (taskEnd > currentTime) {
        currentTime = taskEnd;
      }
    }
    
    // Check for free time after last task until end of work day
    if (currentTime < workEnd) {
      const [ch, cm] = currentTime.split(':').map(Number);
      const [eh, em] = workEnd.split(':').map(Number);
      const duration = (eh + em/60) - (ch + cm/60);
      
      if (duration >= 0.25) {
        freeSlots.push({
          start: currentTime,
          end: workEnd,
          durationHours: duration.toFixed(2)
        });
      }
    }
    
    return freeSlots;
  }

  /**
   * Fetch and store working hours from Google Calendar for a user
   */
  async fetchAndStoreWorkingHours(userUuid, tokens) {
    const pool = this.getPool();
    
    try {
      let currentTokens = tokens;
      if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
        console.log('🔄 [WORKING HOURS] Refreshing expired access token');
        currentTokens = await refreshAccessToken(tokens.refresh_token);
      }

      const auth = createOAuth2ClientWithTokens(currentTokens);
      const calendar = google.calendar({ version: 'v3', auth });
      
      // Fetch calendar settings (contains working hours if set)
      const settingsResponse = await calendar.settings.list();
      const settings = settingsResponse.data.items || [];
      
      // Working hours are typically stored in user's calendar preferences
      // The Google Calendar API doesn't directly expose working hours,
      // but we can derive them from the user's typical event patterns
      // or use the default from calendar settings
      
      // For now, we'll try to get timezone and derive working hours
      const timezoneSetting = settings.find(s => s.id === 'timezone');
      const timezone = timezoneSetting?.value || 'Europe/Helsinki';
      
      // Default working hours structure (can be updated by user or admin)
      const defaultWorkingHours = {
        monday: { start: '09:00', end: '17:00', location: 'office' },
        tuesday: { start: '09:00', end: '17:00', location: 'office' },
        wednesday: { start: '09:00', end: '17:00', location: 'office' },
        thursday: { start: '09:00', end: '17:00', location: 'office' },
        friday: { start: '09:00', end: '17:00', location: 'office' },
        saturday: null,
        sunday: null,
        timezone
      };
      
      // Update user's working hours in the database
      await pool.query(`
        UPDATE users 
        SET working_hours = $1, work_location = $2
        WHERE user_uuid = $3
      `, [JSON.stringify(defaultWorkingHours), 'office', userUuid]);
      
      console.log(`✅ [WORKING HOURS] Updated working hours for user: ${userUuid}`);
      
      return defaultWorkingHours;
    } catch (error) {
      console.error(`❌ [WORKING HOURS] Error fetching working hours:`, error.message);
      throw error;
    }
  }
}

module.exports = new AvailabilitySyncService();
