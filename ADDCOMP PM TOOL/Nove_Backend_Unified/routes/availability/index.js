const express = require("express");
const { getPool } = require("../../config/pgPool");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const availabilitySyncService = require("../../services/availabilitySyncService");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Availability service is running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/user/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json(createApiError("BAD_REQUEST", "startDate and endDate are required"));
    }

    const availability = await availabilitySyncService.getUserAvailability(
      userUuid,
      new Date(startDate),
      new Date(endDate)
    );

    res.json(createApiResponse(true, { availability }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error fetching user availability:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/check/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json(createApiError("BAD_REQUEST", "date is required"));
    }

    const result = await availabilitySyncService.isUserAvailable(userUuid, new Date(date));

    res.json(createApiResponse(true, result));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error checking availability:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/check-assignment-conflicts", async (req, res) => {
  try {
    const { assigneeUuid, startDate, dueDate, excludeWpUuid } = req.body;

    if (!assigneeUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "assigneeUuid is required"));
    }

    if (!startDate && !dueDate) {
      return res.status(400).json(createApiError("BAD_REQUEST", "startDate or dueDate is required"));
    }

    const conflicts = await availabilitySyncService.checkAssignmentConflicts(
      assigneeUuid,
      startDate,
      dueDate,
      excludeWpUuid || null
    );

    res.json(createApiResponse(true, { 
      hasConflicts: conflicts.length > 0,
      conflicts 
    }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error checking assignment conflicts:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/check-time-slot-conflicts", async (req, res) => {
  try {
    const { assigneeUuid, taskDate, date, startTime, endTime, excludeWpUuid } = req.body;
    const effectiveDate = taskDate || date;

    if (!assigneeUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "assigneeUuid is required"));
    }

    if (!effectiveDate) {
      return res.status(400).json(createApiError("BAD_REQUEST", "taskDate or date is required"));
    }

    if (!startTime || !endTime) {
      return res.status(400).json(createApiError("BAD_REQUEST", "startTime and endTime are required"));
    }

    const result = await availabilitySyncService.checkTimeSlotConflicts(
      assigneeUuid,
      effectiveDate,
      startTime,
      endTime,
      excludeWpUuid || null
    );

    res.json(createApiResponse(true, result));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error checking time slot conflicts:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/fetch-working-hours/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const pool = getPool();

    const userResult = await pool.query(`
      SELECT working_hours, work_location, create_ts
      FROM users 
      WHERE user_uuid = $1
    `, [userUuid]);

    if (userResult.rows.length === 0) {
      return res.status(404).json(createApiError("NOT_FOUND", "User not found"));
    }

    const user = userResult.rows[0];
    const rawWorkingHours = user.working_hours;
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const defaultPeriod = { start: '09:00', end: '17:00', location: 'home' };
    
    const defaultWorkingHours = {
      monday: { enabled: true, periods: [{ ...defaultPeriod }] },
      tuesday: { enabled: true, periods: [{ ...defaultPeriod }] },
      wednesday: { enabled: true, periods: [{ ...defaultPeriod }] },
      thursday: { enabled: true, periods: [{ ...defaultPeriod }] },
      friday: { enabled: true, periods: [{ ...defaultPeriod }] },
      saturday: { enabled: false, periods: [{ ...defaultPeriod }] },
      sunday: { enabled: false, periods: [{ ...defaultPeriod }] },
      timezone: 'Europe/Helsinki'
    };

    let workingHours = { ...defaultWorkingHours };
    
    if (rawWorkingHours && typeof rawWorkingHours === 'object') {
      workingHours = { timezone: rawWorkingHours.timezone || 'Europe/Helsinki' };
      
      for (const day of days) {
        const dayData = rawWorkingHours[day];
        if (dayData && typeof dayData === 'object') {
          if ('periods' in dayData && Array.isArray(dayData.periods)) {
            workingHours[day] = {
              enabled: dayData.enabled !== false,
              periods: dayData.periods.map(p => ({
                start: p.start || '09:00',
                end: p.end || '17:00',
                location: p.location || 'home'
              }))
            };
          } else if ('start' in dayData) {
            workingHours[day] = {
              enabled: dayData.enabled !== false && dayData.enabled !== undefined ? dayData.enabled : true,
              periods: [{
                start: dayData.start || '09:00',
                end: dayData.end || '17:00',
                location: dayData.location || 'home'
              }]
            };
          } else {
            workingHours[day] = { ...defaultWorkingHours[day] };
          }
        } else if (dayData === null) {
          workingHours[day] = { enabled: false, periods: [{ ...defaultPeriod }] };
        } else {
          workingHours[day] = { ...defaultWorkingHours[day] };
        }
      }
    }

    res.json(createApiResponse(true, {
      workingHours,
      workLocation: user.work_location,
      syncedAt: user.create_ts
    }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error fetching working hours:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/fetch-working-hours/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { tokens } = req.body;
    const pool = getPool();

    let userTokens = tokens;
    
    // If no tokens provided, fetch from database
    if (!userTokens || !userTokens.access_token) {
      const userResult = await pool.query(`
        SELECT google_access_token, google_refresh_token
        FROM users 
        WHERE user_uuid = $1 AND status = 'ACTIVE'
      `, [userUuid]);
      
      if (userResult.rows.length === 0) {
        return res.status(404).json(createApiError("NOT_FOUND", "User not found"));
      }
      
      const user = userResult.rows[0];
      
      if (!user.google_access_token || !user.google_refresh_token) {
        return res.status(400).json(createApiError("BAD_REQUEST", "User has no Google credentials"));
      }
      
      userTokens = {
        access_token: user.google_access_token,
        refresh_token: user.google_refresh_token
      };
    }

    console.log(`🔄 [AVAILABILITY] Force syncing working hours for user: ${userUuid}`);
    const workingHours = await availabilitySyncService.fetchAndStoreWorkingHours(userUuid, userTokens);

    res.json(createApiResponse(true, { workingHours }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error fetching working hours:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.put("/working-hours/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { workingHours } = req.body;
    const pool = getPool();

    if (!workingHours) {
      return res.status(400).json(createApiError("BAD_REQUEST", "workingHours data is required"));
    }

    console.log(`📝 [AVAILABILITY] Saving working hours for user: ${userUuid}`);
    
    await pool.query(`
      UPDATE users 
      SET working_hours = $1
      WHERE user_uuid = $2
    `, [JSON.stringify(workingHours), userUuid]);

    console.log(`✅ [AVAILABILITY] Working hours saved for user: ${userUuid}`);

    res.json(createApiResponse(true, { workingHours }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error saving working hours:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/manual", async (req, res) => {
  try {
    const { userUuid, startAt, endAt, eventType, title, description, isAllDay } = req.body;

    if (!userUuid || !startAt || !endAt) {
      return res.status(400).json(createApiError("BAD_REQUEST", "userUuid, startAt, and endAt are required"));
    }

    const window = await availabilitySyncService.createManualAvailabilityWindow(userUuid, {
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      eventType,
      title,
      description,
      isAllDay
    });

    res.json(createApiResponse(true, window));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error creating manual availability:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.delete("/manual/:availabilityUuid", async (req, res) => {
  try {
    const { availabilityUuid } = req.params;
    const { userUuid } = req.query;

    if (!userUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "userUuid is required"));
    }

    const deleted = await availabilitySyncService.deleteManualAvailabilityWindow(userUuid, availabilityUuid);

    if (!deleted) {
      return res.status(404).json(createApiError("NOT_FOUND", "Availability window not found"));
    }

    res.json(createApiResponse(true, { deleted: true }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error deleting manual availability:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/settings/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const settings = await availabilitySyncService.getUserCalendarSettings(userUuid);

    res.json(createApiResponse(true, settings || {
      google_calendar_sync_enabled: false,
      sync_primary_calendar: true,
      calendars_to_sync: [],
      out_of_office_keywords: ["Out of Office", "OOO", "Vacation", "Leave", "Time Off", "Sick", "Holiday", "PTO"],
      default_country_code: "FI",
      working_days: [1, 2, 3, 4, 5],
      working_hours_start: "09:00",
      working_hours_end: "17:00",
      timezone: "Europe/Helsinki"
    }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error fetching settings:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/settings/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const settings = req.body;

    const updated = await availabilitySyncService.createOrUpdateUserCalendarSettings(userUuid, settings);

    res.json(createApiResponse(true, updated));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error updating settings:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/sync/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { tokens, timeMin, timeMax, useIncremental } = req.body;

    if (!tokens || !tokens.access_token) {
      return res.status(400).json(createApiError("BAD_REQUEST", "OAuth tokens are required"));
    }

    const result = await availabilitySyncService.syncUserCalendarEvents(userUuid, tokens, {
      timeMin: timeMin ? new Date(timeMin) : undefined,
      timeMax: timeMax ? new Date(timeMax) : undefined,
      useIncremental
    });

    res.json(createApiResponse(true, result));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error syncing calendar:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.get("/holidays", async (req, res) => {
  try {
    const pool = getPool();
    const { countryCode, startDate, endDate } = req.query;

    let query = `
      SELECT * FROM op_public_holidays
      WHERE country_code = $1
    `;
    const params = [countryCode || 'FI'];

    if (startDate && endDate) {
      query += ` AND holiday_date >= $2 AND holiday_date <= $3`;
      params.push(startDate, endDate);
    }

    query += ` ORDER BY holiday_date ASC`;

    const result = await pool.query(query, params);

    res.json(createApiResponse(true, { holidays: result.rows }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error fetching holidays:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/holidays", async (req, res) => {
  try {
    const pool = getPool();
    const { name, holidayDate, countryCode, region, isRecurring, year } = req.body;

    if (!name || !holidayDate) {
      return res.status(400).json(createApiError("BAD_REQUEST", "name and holidayDate are required"));
    }

    const result = await pool.query(`
      INSERT INTO op_public_holidays (name, holiday_date, country_code, region, is_recurring, year)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (holiday_date, country_code, region) DO UPDATE SET
        name = EXCLUDED.name,
        is_recurring = EXCLUDED.is_recurring,
        year = EXCLUDED.year
      RETURNING *
    `, [name, holidayDate, countryCode || 'FI', region, isRecurring ?? true, year]);

    res.json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error creating holiday:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/assignment-rules", async (req, res) => {
  try {
    const pool = getPool();
    const { projectId } = req.query;

    let query, params;

    if (projectId) {
      query = `
        SELECT * FROM op_assignment_rules
        WHERE project_id = $1 OR project_id IS NULL
        ORDER BY project_id NULLS LAST
        LIMIT 1
      `;
      params = [projectId];
    } else {
      query = `SELECT * FROM op_assignment_rules WHERE project_id IS NULL LIMIT 1`;
      params = [];
    }

    const result = await pool.query(query, params);

    res.json(createApiResponse(true, result.rows[0] || {
      allow_weekend_assignment: false,
      allow_holiday_assignment: false,
      require_approval_for_unavailable: true,
      approval_timeout_hours: 8,
      auto_reject_on_timeout: false,
      notify_on_conflict: true
    }));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error fetching assignment rules:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/assignment-rules", async (req, res) => {
  try {
    const pool = getPool();
    const { 
      projectId, allowWeekendAssignment, allowHolidayAssignment,
      requireApprovalForUnavailable, approvalTimeoutHours,
      autoRejectOnTimeout, notifyOnConflict, createdByUuid
    } = req.body;

    const result = await pool.query(`
      INSERT INTO op_assignment_rules (
        project_id, allow_weekend_assignment, allow_holiday_assignment,
        require_approval_for_unavailable, approval_timeout_hours,
        auto_reject_on_timeout, notify_on_conflict, created_by_uuid
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (rule_uuid) DO UPDATE SET
        allow_weekend_assignment = EXCLUDED.allow_weekend_assignment,
        allow_holiday_assignment = EXCLUDED.allow_holiday_assignment,
        require_approval_for_unavailable = EXCLUDED.require_approval_for_unavailable,
        approval_timeout_hours = EXCLUDED.approval_timeout_hours,
        auto_reject_on_timeout = EXCLUDED.auto_reject_on_timeout,
        notify_on_conflict = EXCLUDED.notify_on_conflict,
        updated_at = NOW()
      RETURNING *
    `, [
      projectId || null,
      allowWeekendAssignment ?? false,
      allowHolidayAssignment ?? false,
      requireApprovalForUnavailable ?? true,
      approvalTimeoutHours ?? 8,
      autoRejectOnTimeout ?? false,
      notifyOnConflict ?? true,
      createdByUuid
    ]);

    res.json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error("❌ [AVAILABILITY] Error saving assignment rules:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

module.exports = router;
