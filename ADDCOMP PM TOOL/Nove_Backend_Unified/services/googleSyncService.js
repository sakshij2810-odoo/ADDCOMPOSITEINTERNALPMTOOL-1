const { google } = require('googleapis');
const { getPool } = require('../config/pgPool');
const GoogleTasksService = require('./googleTasksService');
const GoogleCalendarService = require('./googleCalendarService');

class GoogleSyncService {
  constructor() {
    this.pool = getPool();
  }

  createOAuthClient(user) {
    const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    console.log(`🔐 [GOOGLE SYNC] Creating OAuth client:`, {
      hasClientId: !!clientId,
      hasClientSecret: !!clientSecret,
      hasAccessToken: !!user.google_access_token,
      hasRefreshToken: !!user.google_refresh_token
    });
    
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
    oauth2Client.setCredentials({
      access_token: user.google_access_token,
      refresh_token: user.google_refresh_token,
    });
    return oauth2Client;
  }

  async getUserById(userUuid) {
    const result = await this.pool.query(
      `SELECT user_uuid, email, first_name, last_name, google_access_token, google_refresh_token
       FROM users WHERE user_uuid = $1 AND status = 'ACTIVE'`,
      [userUuid]
    );
    return result.rows[0] || null;
  }

  async getProjectById(projectId) {
    const result = await this.pool.query(
      `SELECT id, project_uuid, name, identifier, google_chat_space_id, google_chat_space_name, 
              google_task_list_id, google_sync_enabled
       FROM op_projects WHERE id = $1`,
      [projectId]
    );
    return result.rows[0] || null;
  }

  async getProjectByUuid(projectUuid) {
    const result = await this.pool.query(
      `SELECT id, project_uuid, name, identifier, google_chat_space_id, google_chat_space_name, 
              google_task_list_id, google_sync_enabled
       FROM op_projects WHERE project_uuid = $1`,
      [projectUuid]
    );
    return result.rows[0] || null;
  }

  async logSync(entityType, entityId, googleResourceType, googleResourceId, syncDirection, syncStatus, details = null, errorMessage = null) {
    try {
      await this.pool.query(
        `INSERT INTO google_sync_log (entity_type, entity_id, google_resource_type, google_resource_id, sync_direction, sync_status, sync_details, error_message)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [entityType, entityId, googleResourceType, googleResourceId, syncDirection, syncStatus, details ? JSON.stringify(details) : null, errorMessage]
      );
    } catch (error) {
      console.error('Failed to log sync:', error.message);
    }
  }

  async syncWorkPackageToGoogle(workPackageId, userUuid, operation = 'create') {
    console.log(`🔄 [GOOGLE SYNC] Syncing work package ${workPackageId} to Google (${operation})`);

    try {
      const wpResult = await this.pool.query(
        `SELECT wp.*, p.name as project_name, p.project_uuid, p.google_chat_space_id, p.google_task_list_id, p.google_sync_enabled,
                u.first_name || ' ' || u.last_name as assigned_to_name
         FROM op_work_packages wp
         JOIN op_projects p ON wp.project_id = p.id
         LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
         WHERE wp.id = $1`,
        [workPackageId]
      );

      if (wpResult.rows.length === 0) {
        console.log('⚠️ [GOOGLE SYNC] Work package not found:', workPackageId);
        return { success: false, error: 'Work package not found' };
      }

      const workPackage = wpResult.rows[0];
      
      if (!workPackage.google_sync_enabled) {
        console.log('⏭️ [GOOGLE SYNC] Sync disabled for project:', workPackage.project_name);
        return { success: true, skipped: true, reason: 'Sync disabled for project' };
      }

      const user = await this.getUserById(userUuid);
      if (!user || !user.google_access_token) {
        console.log('⚠️ [GOOGLE SYNC] User has no Google credentials:', userUuid);
        return { success: true, skipped: true, reason: 'User has no Google credentials' };
      }

      const auth = this.createOAuthClient(user);
      const results = {
        googleTask: null,
        calendarEvent: null,
        chatNotification: null,
      };

      // Determine if task has time slot (start_time AND end_time)
      const hasTimeSlot = workPackage.start_time && workPackage.end_time;

      if (operation === 'create') {
        if (hasTimeSlot) {
          // Tasks WITH time slots → Create Calendar Event (for proper time blocking)
          console.log('📅 [GOOGLE SYNC] Task has time slot, creating Calendar Event instead of Google Task');
          try {
            const calendarResult = await this.createCalendarEventForAssignee(auth, workPackage);
            results.calendarEvent = calendarResult;
          } catch (calError) {
            console.error('⚠️ [GOOGLE SYNC] Failed to create Calendar Event:', calError.message);
            results.calendarEvent = { error: calError.message };
          }
        } else {
          // Tasks WITHOUT time slots → Create Google Task
          try {
            const taskResult = await this.createGoogleTask(auth, workPackage, user);
            results.googleTask = taskResult;
          } catch (taskError) {
            console.error('⚠️ [GOOGLE SYNC] Failed to create Google Task:', taskError.message);
            results.googleTask = { error: taskError.message };
          }
        }

        if (workPackage.google_chat_space_id) {
          const chatResult = await this.notifyGoogleChat(workPackage, 'created', user, auth);
          results.chatNotification = chatResult;
        }

        await this.logSync('work_package', workPackageId, hasTimeSlot ? 'calendar_event' : 'task', 
          hasTimeSlot ? results.calendarEvent?.id : results.googleTask?.id, 'push', 'success', results);
      } else if (operation === 'update') {
        if (hasTimeSlot) {
          // Tasks WITH time slots → Use Calendar Event
          if (workPackage.google_calendar_event_id) {
            try {
              const calendarResult = await this.updateCalendarEventForAssignee(auth, workPackage);
              results.calendarEvent = calendarResult;
            } catch (calError) {
              console.error('⚠️ [GOOGLE SYNC] Failed to update Calendar Event:', calError.message);
              results.calendarEvent = { error: calError.message };
            }
          } else if (workPackage.assigned_to_uuid) {
            // No Calendar Event exists yet - create one
            console.log('📅 [GOOGLE SYNC] Task has time slot but no Calendar Event, creating one');
            try {
              const calendarResult = await this.createCalendarEventForAssignee(auth, workPackage);
              results.calendarEvent = calendarResult;
            } catch (calError) {
              console.error('⚠️ [GOOGLE SYNC] Failed to create Calendar Event on update:', calError.message);
              results.calendarEvent = { error: calError.message };
            }
          }
        } else {
          // Tasks WITHOUT time slots → Use Google Task
          if (workPackage.google_task_id) {
            try {
              const taskResult = await this.updateGoogleTask(auth, workPackage);
              results.googleTask = taskResult;
            } catch (taskError) {
              console.error('⚠️ [GOOGLE SYNC] Failed to update Google Task:', taskError.message);
              results.googleTask = { error: taskError.message };
            }
          } else if (workPackage.assigned_to_uuid) {
            // No Google Task exists yet but task now has an assignee - create new Google Task
            console.log('📋 [GOOGLE SYNC] Task has assignee but no Google Task ID, creating new Google Task');
            try {
              const taskResult = await this.createGoogleTask(auth, workPackage, user);
              results.googleTask = taskResult;
            } catch (taskError) {
              console.error('⚠️ [GOOGLE SYNC] Failed to create Google Task on update:', taskError.message);
              results.googleTask = { error: taskError.message };
            }
          }
        }

        if (workPackage.google_chat_space_id) {
          const chatResult = await this.notifyGoogleChat(workPackage, 'updated', user, auth);
          results.chatNotification = chatResult;
        }

        await this.logSync('work_package', workPackageId, hasTimeSlot ? 'calendar_event' : 'task', 
          hasTimeSlot ? workPackage.google_calendar_event_id : workPackage.google_task_id, 'push', 'success', results);
      } else if (operation === 'delete') {
        try {
          if (workPackage.google_task_id) {
            await this.deleteGoogleTask(auth, workPackage);
          }
        } catch (taskError) {
          console.error('⚠️ [GOOGLE SYNC] Failed to delete Google Task:', taskError.message);
        }
        try {
          if (workPackage.google_calendar_event_id) {
            await this.deleteCalendarEvent(auth, workPackage);
          }
        } catch (calError) {
          console.error('⚠️ [GOOGLE SYNC] Failed to delete Calendar Event:', calError.message);
        }
        
        if (workPackage.google_chat_space_id) {
          const chatResult = await this.notifyGoogleChat(workPackage, 'deleted', user, auth);
          results.chatNotification = chatResult;
        }
        
        try {
          await this.pool.query(
            `UPDATE op_work_packages 
             SET google_task_id = NULL, google_task_list_id = NULL, google_calendar_event_id = NULL
             WHERE id = $1`,
            [workPackageId]
          );
          await this.pool.query(
            `DELETE FROM google_space_task_mapping WHERE work_package_id = $1`,
            [workPackageId]
          );
        } catch (cleanupError) {
          console.error('⚠️ [GOOGLE SYNC] Failed to clear Google IDs:', cleanupError.message);
        }
        
        await this.logSync('work_package', workPackageId, 'task', workPackage.google_task_id, 'push', 'success', { operation: 'delete' });
      }

      console.log('✅ [GOOGLE SYNC] Work package synced successfully:', workPackageId);
      return { success: true, results };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Error syncing work package:', error.message);
      try {
        await this.logSync('work_package', workPackageId, 'task', null, 'push', 'failed', null, error.message);
      } catch (logError) {
        console.error('❌ [GOOGLE SYNC] Failed to log sync error:', logError.message);
      }
      return { success: false, error: error.message };
    }
  }

  async createGoogleTask(auth, workPackage, user) {
    try {
      if (!workPackage.assigned_to_uuid) {
        console.log('📋 [GOOGLE SYNC] No assignee for work package, skipping Google Task creation');
        return { skipped: true, reason: 'No assignee' };
      }

      const assigneeResult = await this.pool.query(
        `SELECT mtl.user_uuid, mtl.google_task_list_id, u.google_access_token, u.google_refresh_token, u.email, u.first_name, u.last_name
         FROM op_member_task_lists mtl
         JOIN users u ON mtl.user_uuid = u.user_uuid
         WHERE mtl.project_id = $1 
           AND mtl.user_uuid = $2
           AND u.google_access_token IS NOT NULL
           AND u.status = 'ACTIVE'`,
        [workPackage.project_id, workPackage.assigned_to_uuid]
      );

      if (assigneeResult.rows.length === 0) {
        console.log('📋 [GOOGLE SYNC] Assignee has no task list for this project or no Google credentials, skipping');
        return { skipped: true, reason: 'Assignee has no task list or Google credentials' };
      }

      const assignee = assigneeResult.rows[0];
      console.log(`📋 [GOOGLE SYNC] Creating task in assignee's task list: ${assignee.email}`);

      const assigneeAuth = this.createOAuthClient(assignee);
      const tasksService = new GoogleTasksService(assigneeAuth);
      
      const taskTitle = workPackage.subject;
      const taskNotes = this.formatTaskNotes(workPackage);

      // Build due datetime with time if available
      let dueDateTime = null;
      if (workPackage.due_date) {
        const dueDate = new Date(workPackage.due_date);
        // If end_time is set, use it as the due time (e.g., "11:00:00" -> 11:00)
        if (workPackage.end_time) {
          const [hours, minutes] = workPackage.end_time.split(':');
          dueDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
        }
        dueDateTime = dueDate.toISOString();
      }

      const googleTask = await tasksService.createTask(assignee.google_task_list_id, {
        title: taskTitle,
        notes: taskNotes,
        dueDate: dueDateTime,
      });

      await this.pool.query(
        `UPDATE op_work_packages 
         SET google_task_id = $1, google_task_list_id = $2, last_google_sync_at = NOW()
         WHERE id = $3`,
        [googleTask.id, assignee.google_task_list_id, workPackage.id]
      );

      console.log(`✅ [GOOGLE SYNC] Created Google Task for assignee ${assignee.email}:`, googleTask.id);

      return googleTask;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to create Google Task:', error.message);
      throw error;
    }
  }

  formatTaskNotesWithAssignee(workPackage) {
    let notes = `📋 Assigned to: ${workPackage.assigned_to_name || 'You'}\n\n`;
    notes += this.formatTaskNotes(workPackage);
    return notes;
  }

  async updateGoogleTask(auth, workPackage) {
    try {
      if (!workPackage.google_task_id || !workPackage.google_task_list_id) {
        console.log('📋 [GOOGLE SYNC] No Google Task ID to update');
        return { skipped: true, reason: 'No Google Task ID' };
      }

      if (!workPackage.assigned_to_uuid) {
        console.log('📋 [GOOGLE SYNC] No assignee for work package, cannot update Google Task');
        return { skipped: true, reason: 'No assignee' };
      }

      const assigneeResult = await this.pool.query(
        `SELECT mtl.user_uuid, mtl.google_task_list_id, u.google_access_token, u.google_refresh_token, u.email
         FROM op_member_task_lists mtl
         JOIN users u ON mtl.user_uuid = u.user_uuid
         WHERE mtl.project_id = $1 
           AND mtl.user_uuid = $2
           AND u.google_access_token IS NOT NULL
           AND u.status = 'ACTIVE'`,
        [workPackage.project_id, workPackage.assigned_to_uuid]
      );

      if (assigneeResult.rows.length === 0) {
        console.log('📋 [GOOGLE SYNC] Assignee has no task list or Google credentials, skipping update');
        return { skipped: true, reason: 'Assignee has no task list or Google credentials' };
      }

      const assignee = assigneeResult.rows[0];
      console.log(`📋 [GOOGLE SYNC] Updating task in assignee's task list: ${assignee.email}`);

      const assigneeAuth = this.createOAuthClient(assignee);
      const tasksService = new GoogleTasksService(assigneeAuth);
      
      const taskTitle = workPackage.subject;
      const taskNotes = this.formatTaskNotes(workPackage);

      const statusResult = await this.pool.query(
        'SELECT is_closed FROM op_statuses WHERE id = $1',
        [workPackage.status_id]
      );
      const isClosed = statusResult.rows[0]?.is_closed || false;

      const updates = {
        title: taskTitle,
        notes: taskNotes,
        status: isClosed ? 'completed' : 'needsAction',
      };

      if (workPackage.due_date) {
        const dueDate = new Date(workPackage.due_date);
        // If end_time is set, use it as the due time
        if (workPackage.end_time) {
          const [hours, minutes] = workPackage.end_time.split(':');
          dueDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
        }
        updates.due = dueDate.toISOString();
      }

      if (isClosed) {
        updates.completed = new Date().toISOString();
      }

      const googleTask = await tasksService.updateTask(
        workPackage.google_task_list_id,
        workPackage.google_task_id,
        updates
      );

      await this.pool.query(
        `UPDATE op_work_packages SET last_google_sync_at = NOW() WHERE id = $1`,
        [workPackage.id]
      );

      console.log(`✅ [GOOGLE SYNC] Updated Google Task for assignee ${assignee.email}:`, googleTask.id);
      return googleTask;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to update Google Task:', error.message);
      throw error;
    }
  }

  async deleteGoogleTask(auth, workPackage) {
    try {
      if (!workPackage.google_task_id || !workPackage.google_task_list_id) {
        return { success: true, skipped: true };
      }

      if (!workPackage.assigned_to_uuid) {
        console.log('📋 [GOOGLE SYNC] No assignee for work package, cannot delete Google Task');
        return { success: true, skipped: true, reason: 'No assignee' };
      }

      const assigneeResult = await this.pool.query(
        `SELECT mtl.user_uuid, mtl.google_task_list_id, u.google_access_token, u.google_refresh_token, u.email
         FROM op_member_task_lists mtl
         JOIN users u ON mtl.user_uuid = u.user_uuid
         WHERE mtl.project_id = $1 
           AND mtl.user_uuid = $2
           AND u.google_access_token IS NOT NULL
           AND u.status = 'ACTIVE'`,
        [workPackage.project_id, workPackage.assigned_to_uuid]
      );

      if (assigneeResult.rows.length === 0) {
        console.log('📋 [GOOGLE SYNC] Assignee has no task list or Google credentials, skipping delete');
        return { success: true, skipped: true, reason: 'Assignee has no task list or Google credentials' };
      }

      const assignee = assigneeResult.rows[0];
      const assigneeAuth = this.createOAuthClient(assignee);
      const tasksService = new GoogleTasksService(assigneeAuth);
      
      await tasksService.deleteTask(workPackage.google_task_list_id, workPackage.google_task_id);

      console.log(`✅ [GOOGLE SYNC] Deleted Google Task for assignee ${assignee.email}:`, workPackage.google_task_id);
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to delete Google Task:', error.message);
      throw error;
    }
  }

  async createCalendarEvent(auth, workPackage) {
    try {
      const calendarService = new GoogleCalendarService(auth);
      
      const hasTimeSlot = workPackage.start_time && workPackage.end_time;
      let event;

      if (hasTimeSlot) {
        const taskDate = workPackage.start_date || workPackage.due_date;
        const dateStr = typeof taskDate === 'string' 
          ? taskDate.split('T')[0] 
          : new Date(taskDate).toISOString().split('T')[0];
        
        const startTimeStr = workPackage.start_time.substring(0, 5);
        const endTimeStr = workPackage.end_time.substring(0, 5);
        
        const startDateTime = `${dateStr}T${startTimeStr}:00`;
        const endDateTime = `${dateStr}T${endTimeStr}:00`;

        console.log(`📅 [GOOGLE SYNC] Creating timed event: ${startDateTime} to ${endDateTime}`);

        event = {
          summary: workPackage.subject,
          description: this.formatCalendarDescription(workPackage),
          start: {
            dateTime: startDateTime,
            timeZone: 'Europe/Helsinki',
          },
          end: {
            dateTime: endDateTime,
            timeZone: 'Europe/Helsinki',
          },
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'popup', minutes: 60 },
              { method: 'popup', minutes: 15 },
            ],
          },
        };
      } else {
        const startDate = workPackage.start_date 
          ? new Date(workPackage.start_date)
          : new Date(workPackage.due_date);
        const endDate = new Date(workPackage.due_date);
        endDate.setDate(endDate.getDate() + 1);

        console.log(`📅 [GOOGLE SYNC] Creating all-day event: ${startDate.toISOString().split('T')[0]}`);

        event = {
          summary: workPackage.subject,
          description: this.formatCalendarDescription(workPackage),
          start: {
            date: startDate.toISOString().split('T')[0],
          },
          end: {
            date: endDate.toISOString().split('T')[0],
          },
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'popup', minutes: 1440 },
              { method: 'popup', minutes: 60 },
            ],
          },
        };
      }

      const calendarEvent = await calendarService.createEvent('primary', event);

      await this.pool.query(
        `UPDATE op_work_packages SET google_calendar_event_id = $1 WHERE id = $2`,
        [calendarEvent.id, workPackage.id]
      );

      console.log('✅ [GOOGLE SYNC] Created Calendar Event:', calendarEvent.id);
      return calendarEvent;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to create Calendar Event:', error.message);
      throw error;
    }
  }

  async updateCalendarEvent(auth, workPackage) {
    try {
      if (!workPackage.google_calendar_event_id) {
        return { success: true, skipped: true };
      }

      const calendarService = new GoogleCalendarService(auth);
      
      const hasTimeSlot = workPackage.start_time && workPackage.end_time;
      let event;

      if (hasTimeSlot) {
        const taskDate = workPackage.start_date || workPackage.due_date;
        const dateStr = typeof taskDate === 'string' 
          ? taskDate.split('T')[0] 
          : new Date(taskDate).toISOString().split('T')[0];
        
        const startTimeStr = workPackage.start_time.substring(0, 5);
        const endTimeStr = workPackage.end_time.substring(0, 5);
        
        const startDateTime = `${dateStr}T${startTimeStr}:00`;
        const endDateTime = `${dateStr}T${endTimeStr}:00`;

        console.log(`📅 [GOOGLE SYNC] Updating to timed event: ${startDateTime} to ${endDateTime}`);

        event = {
          summary: workPackage.subject,
          description: this.formatCalendarDescription(workPackage),
          start: {
            dateTime: startDateTime,
            timeZone: 'Europe/Helsinki',
          },
          end: {
            dateTime: endDateTime,
            timeZone: 'Europe/Helsinki',
          },
        };
      } else {
        const startDate = workPackage.start_date 
          ? new Date(workPackage.start_date)
          : new Date(workPackage.due_date);
        const endDate = new Date(workPackage.due_date);
        endDate.setDate(endDate.getDate() + 1);

        console.log(`📅 [GOOGLE SYNC] Updating to all-day event: ${startDate.toISOString().split('T')[0]}`);

        event = {
          summary: workPackage.subject,
          description: this.formatCalendarDescription(workPackage),
          start: {
            date: startDate.toISOString().split('T')[0],
          },
          end: {
            date: endDate.toISOString().split('T')[0],
          },
        };
      }

      const calendarEvent = await calendarService.updateEvent('primary', workPackage.google_calendar_event_id, event);

      console.log('✅ [GOOGLE SYNC] Updated Calendar Event:', calendarEvent.id);
      return calendarEvent;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to update Calendar Event:', error.message);
      throw error;
    }
  }

  async deleteCalendarEvent(auth, workPackage) {
    try {
      if (!workPackage.google_calendar_event_id) {
        return { success: true, skipped: true };
      }

      const calendarService = new GoogleCalendarService(auth);
      await calendarService.deleteEvent('primary', workPackage.google_calendar_event_id);

      console.log('✅ [GOOGLE SYNC] Deleted Calendar Event:', workPackage.google_calendar_event_id);
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to delete Calendar Event:', error.message);
      throw error;
    }
  }

  // Create calendar event in the ASSIGNEE's calendar (for timed tasks)
  async createCalendarEventForAssignee(auth, workPackage) {
    try {
      if (!workPackage.assigned_to_uuid) {
        console.log('📅 [GOOGLE SYNC] No assignee for work package, skipping Calendar Event creation');
        return { skipped: true, reason: 'No assignee' };
      }

      // Get assignee's Google credentials
      const assigneeResult = await this.pool.query(
        `SELECT u.user_uuid, u.google_access_token, u.google_refresh_token, u.email, u.first_name, u.last_name
         FROM users u
         WHERE u.user_uuid = $1
           AND u.google_access_token IS NOT NULL
           AND u.status = 'ACTIVE'`,
        [workPackage.assigned_to_uuid]
      );

      if (assigneeResult.rows.length === 0) {
        console.log('📅 [GOOGLE SYNC] Assignee has no Google credentials, skipping Calendar Event');
        return { skipped: true, reason: 'Assignee has no Google credentials' };
      }

      const assignee = assigneeResult.rows[0];
      console.log(`📅 [GOOGLE SYNC] Creating calendar event in assignee's calendar: ${assignee.email}`);

      const assigneeAuth = this.createOAuthClient(assignee);
      const calendarService = new GoogleCalendarService(assigneeAuth);

      // Build event with start_time and end_time
      const taskDate = workPackage.start_date || workPackage.due_date;
      const dateStr = typeof taskDate === 'string' 
        ? taskDate.split('T')[0] 
        : new Date(taskDate).toISOString().split('T')[0];
      
      const startTimeStr = workPackage.start_time.substring(0, 5);
      const endTimeStr = workPackage.end_time.substring(0, 5);
      
      const startDateTime = `${dateStr}T${startTimeStr}:00`;
      const endDateTime = `${dateStr}T${endTimeStr}:00`;

      console.log(`📅 [GOOGLE SYNC] Creating timed event for assignee: ${startDateTime} to ${endDateTime}`);

      const event = {
        summary: `[NOVE] ${workPackage.subject}`,
        description: this.formatCalendarDescription(workPackage),
        start: {
          dateTime: startDateTime,
          timeZone: 'Europe/Helsinki',
        },
        end: {
          dateTime: endDateTime,
          timeZone: 'Europe/Helsinki',
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 60 },
            { method: 'popup', minutes: 15 },
          ],
        },
      };

      const calendarEvent = await calendarService.createEvent('primary', event);

      await this.pool.query(
        `UPDATE op_work_packages SET google_calendar_event_id = $1, last_google_sync_at = NOW() WHERE id = $2`,
        [calendarEvent.id, workPackage.id]
      );

      console.log(`✅ [GOOGLE SYNC] Created Calendar Event for assignee ${assignee.email}:`, calendarEvent.id);
      return calendarEvent;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to create Calendar Event for assignee:', error.message);
      throw error;
    }
  }

  // Update calendar event in the ASSIGNEE's calendar
  async updateCalendarEventForAssignee(auth, workPackage) {
    try {
      if (!workPackage.google_calendar_event_id) {
        console.log('📅 [GOOGLE SYNC] No Calendar Event ID to update');
        return { skipped: true, reason: 'No Calendar Event ID' };
      }

      if (!workPackage.assigned_to_uuid) {
        console.log('📅 [GOOGLE SYNC] No assignee for work package, cannot update Calendar Event');
        return { skipped: true, reason: 'No assignee' };
      }

      // Get assignee's Google credentials
      const assigneeResult = await this.pool.query(
        `SELECT u.user_uuid, u.google_access_token, u.google_refresh_token, u.email
         FROM users u
         WHERE u.user_uuid = $1
           AND u.google_access_token IS NOT NULL
           AND u.status = 'ACTIVE'`,
        [workPackage.assigned_to_uuid]
      );

      if (assigneeResult.rows.length === 0) {
        console.log('📅 [GOOGLE SYNC] Assignee has no Google credentials, skipping Calendar Event update');
        return { skipped: true, reason: 'Assignee has no Google credentials' };
      }

      const assignee = assigneeResult.rows[0];
      console.log(`📅 [GOOGLE SYNC] Updating calendar event in assignee's calendar: ${assignee.email}`);

      const assigneeAuth = this.createOAuthClient(assignee);
      const calendarService = new GoogleCalendarService(assigneeAuth);

      // Build event with start_time and end_time
      const taskDate = workPackage.start_date || workPackage.due_date;
      const dateStr = typeof taskDate === 'string' 
        ? taskDate.split('T')[0] 
        : new Date(taskDate).toISOString().split('T')[0];
      
      const startTimeStr = workPackage.start_time.substring(0, 5);
      const endTimeStr = workPackage.end_time.substring(0, 5);
      
      const startDateTime = `${dateStr}T${startTimeStr}:00`;
      const endDateTime = `${dateStr}T${endTimeStr}:00`;

      console.log(`📅 [GOOGLE SYNC] Updating timed event for assignee: ${startDateTime} to ${endDateTime}`);

      const event = {
        summary: `[NOVE] ${workPackage.subject}`,
        description: this.formatCalendarDescription(workPackage),
        start: {
          dateTime: startDateTime,
          timeZone: 'Europe/Helsinki',
        },
        end: {
          dateTime: endDateTime,
          timeZone: 'Europe/Helsinki',
        },
      };

      const calendarEvent = await calendarService.updateEvent('primary', workPackage.google_calendar_event_id, event);

      await this.pool.query(
        `UPDATE op_work_packages SET last_google_sync_at = NOW() WHERE id = $1`,
        [workPackage.id]
      );

      console.log(`✅ [GOOGLE SYNC] Updated Calendar Event for assignee ${assignee.email}:`, calendarEvent.id);
      return calendarEvent;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to update Calendar Event for assignee:', error.message);
      throw error;
    }
  }

  async notifyGoogleChat(workPackage, action, user, auth) {
    try {
      if (!workPackage.google_chat_space_id) {
        return { success: true, skipped: true, reason: 'No Chat space linked' };
      }

      if (!auth) {
        console.log('⚠️ [GOOGLE SYNC] No user auth provided for Chat notification');
        return { success: true, skipped: true, reason: 'No user auth for Chat' };
      }

      const userChatService = require('./userGoogleChatService');
      const appUrl = process.env.APP_URL || 'https://nove.addcomposites.com';
      
      const actionEmojis = { created: '📋', updated: '✏️', completed: '✅', deleted: '🗑️' };
      const actionTexts = { created: 'New Task Created', updated: 'Task Updated', completed: 'Task Completed', deleted: 'Task Removed' };
      const actionEmoji = actionEmojis[action] || '📋';
      const actionText = actionTexts[action] || 'Task Update';
      const userName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'Unknown';
      const assigneeName = workPackage.assigned_to_name || 'Unassigned';
      const dueDate = workPackage.due_date ? new Date(workPackage.due_date).toLocaleDateString() : 'No due date';

      // Send as plain text message (same as welcome message) - works with user's OAuth
      const messageText = 
        `${actionEmoji} *${actionText}*\n\n` +
        `📋 *Task:* ${workPackage.subject}\n` +
        `📁 *Project:* ${workPackage.project_name || 'Project'}\n` +
        `👤 *Assignee:* ${assigneeName}\n` +
        `📅 *Due Date:* ${dueDate}\n` +
        `👤 *${action === 'created' ? 'Created by' : 'Updated by'}:* ${userName}\n\n` +
        `🔗 *View in NOVE:* ${appUrl}/openProjects/${workPackage.project_uuid}/work-packages/${workPackage.id}`;

      await userChatService.sendMessage(auth, workPackage.google_chat_space_id, messageText);

      console.log('✅ [GOOGLE SYNC] Sent Chat notification to space:', workPackage.google_chat_space_id);
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to send Chat notification:', error.message);
      return { success: false, error: error.message };
    }
  }

  async linkProjectToGoogleSpace(projectUuid, googleSpaceId, googleSpaceName, googleTaskListId = null) {
    try {
      await this.pool.query(
        `UPDATE op_projects 
         SET google_chat_space_id = $1, 
             google_chat_space_name = $2,
             google_task_list_id = $3,
             google_sync_enabled = true
         WHERE project_uuid = $4`,
        [googleSpaceId, googleSpaceName, googleTaskListId, projectUuid]
      );

      console.log('✅ [GOOGLE SYNC] Linked project to Google Space:', { projectUuid, googleSpaceId });
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to link project to space:', error.message);
      throw error;
    }
  }

  async setupProjectGoogleSync(projectUuid, googleSpaceId, googleSpaceName, userUuid) {
    console.log(`🚀 [GOOGLE SYNC] Setting up full Google sync for project: ${projectUuid}`);

    try {
      const projectResult = await this.pool.query(
        `SELECT id, name, identifier FROM op_projects WHERE project_uuid = $1`,
        [projectUuid]
      );

      if (projectResult.rows.length === 0) {
        return { success: false, error: 'Project not found' };
      }

      const project = projectResult.rows[0];
      let taskListId = null;
      let taskListUrl = null;

      const user = await this.getUserById(userUuid);
      if (!user || !user.google_access_token) {
        console.error('❌ [GOOGLE SYNC] User has no Google credentials');
        return { success: false, error: 'User has no Google credentials. Please re-authenticate with Google.' };
      }

      try {
        const auth = this.createOAuthClient(user);
        const tasksService = new GoogleTasksService(auth);

        const taskListTitle = project.name;
        const taskList = await tasksService.createTaskList(taskListTitle);
        
        taskListId = taskList.id;
        taskListUrl = `https://tasks.google.com/embed/list/${encodeURIComponent(taskListId)}`;
        
        console.log(`✅ [GOOGLE SYNC] Created Task List: ${taskListTitle} (${taskListId})`);

      } catch (taskError) {
        console.error('❌ [GOOGLE SYNC] Failed to create Task List:', taskError.message);
        return { 
          success: false, 
          error: `Failed to create Google Task List: ${taskError.message}. Please ensure you have granted Google Tasks permission.` 
        };
      }

      await this.pool.query(
        `UPDATE op_projects 
         SET google_chat_space_id = $1, 
             google_chat_space_name = $2,
             google_task_list_id = $3,
             google_sync_enabled = true
         WHERE project_uuid = $4`,
        [googleSpaceId, googleSpaceName, taskListId, projectUuid]
      );

      try {
        const googleChatService = require('./googleChatService');
        
        if (googleChatService.isAvailable()) {
          await googleChatService.initialize();
          
          const appUrl = process.env.APP_URL || 'https://nove.addcomposites.com';
          
          const welcomeCard = [{
            cardId: `project-welcome-${Date.now()}`,
            card: {
              header: {
                title: '🎉 Project Connected to NOVE',
                subtitle: project.name,
                imageUrl: 'https://www.gstatic.com/images/branding/product/2x/tasks_2020q4_48dp.png',
                imageType: 'CIRCLE'
              },
              sections: [
                {
                  header: 'Google Sync Enabled',
                  widgets: [
                    {
                      decoratedText: {
                        topLabel: 'Project',
                        text: project.name,
                        startIcon: { knownIcon: 'BOOKMARK' }
                      }
                    },
                    {
                      decoratedText: {
                        topLabel: 'Identifier',
                        text: project.identifier || projectUuid.substring(0, 8),
                        startIcon: { knownIcon: 'DESCRIPTION' }
                      }
                    },
                    taskListId ? {
                      decoratedText: {
                        topLabel: 'Task List Created',
                        text: project.name,
                        startIcon: { knownIcon: 'STAR' }
                      }
                    } : null,
                    {
                      textParagraph: {
                        text: '<b>What happens now:</b><br>• Work packages created in NOVE will appear as Google Tasks<br>• Task updates sync to Google Calendar<br>• Notifications will be posted to this space'
                      }
                    }
                  ].filter(Boolean)
                },
                {
                  widgets: [
                    {
                      buttonList: {
                        buttons: [
                          {
                            text: 'Open Project in NOVE',
                            onClick: { openLink: { url: `${appUrl}/projects/${projectUuid}/work-packages` } }
                          },
                          taskListId ? {
                            text: 'View Google Tasks',
                            onClick: { openLink: { url: taskListUrl } }
                          } : null
                        ].filter(Boolean)
                      }
                    }
                  ]
                }
              ]
            }
          }];

          await googleChatService.sendCardMessage(googleSpaceId, welcomeCard);
          console.log('✅ [GOOGLE SYNC] Sent welcome message to Chat Space');
        }
      } catch (chatError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to send welcome message:', chatError.message);
      }

      console.log('✅ [GOOGLE SYNC] Project Google sync setup complete:', {
        projectUuid,
        googleSpaceId,
        taskListId
      });

      return { 
        success: true, 
        taskListId,
        taskListUrl,
        googleSpaceId,
        googleSpaceName
      };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to setup project Google sync:', error.message);
      throw error;
    }
  }

  async autoSetupProjectGoogleSync(projectId, projectName, projectIdentifier, projectUuid, userUuid, memberEmails = []) {
    console.log(`🚀 [GOOGLE SYNC] Auto-setting up Google sync for new project: ${projectName}`);

    try {
      const user = await this.getUserById(userUuid);
      if (!user || !user.google_access_token) {
        console.log('⏭️ [GOOGLE SYNC] User has no Google credentials, skipping auto-setup');
        return { success: true, skipped: true, reason: 'User has no Google credentials' };
      }

      const auth = this.createOAuthClient(user);
      const userChatService = require('./userGoogleChatService');
      const GoogleTasksService = require('./googleTasksService');

      let googleSpaceId = null;
      let googleSpaceName = null;
      let taskListId = null;
      let taskListUrl = null;

      try {
        const spaceDisplayName = projectName;
        const space = await userChatService.createSpace(auth, spaceDisplayName, 'SPACE');
        
        googleSpaceId = space.name;
        googleSpaceName = space.displayName || spaceDisplayName;
        
        console.log(`✅ [GOOGLE SYNC] Created Chat Space: ${googleSpaceId}`);

      } catch (spaceError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to create Chat Space:', spaceError.message);
        return { success: false, error: `Failed to create Google Chat Space: ${spaceError.message}` };
      }

      try {
        const tasksService = new GoogleTasksService(auth);
        const taskListTitle = projectName;
        const taskList = await tasksService.createTaskList(taskListTitle);
        
        taskListId = taskList.id;
        taskListUrl = `https://tasks.google.com/embed/list/${encodeURIComponent(taskListId)}`;
        
        console.log(`✅ [GOOGLE SYNC] Created Task List for creator: ${taskListId}`);

        await this.pool.query(
          `INSERT INTO op_member_task_lists (project_id, user_uuid, google_task_list_id, google_task_list_url)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (project_id, user_uuid) DO UPDATE SET 
             google_task_list_id = EXCLUDED.google_task_list_id,
             google_task_list_url = EXCLUDED.google_task_list_url,
             updated_at = NOW()`,
          [projectId, userUuid, taskListId, taskListUrl]
        );

      } catch (taskError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to create Task List:', taskError.message);
        return { success: false, error: `Failed to create Google Task List: ${taskError.message}` };
      }

      await this.pool.query(
        `UPDATE op_projects 
         SET google_chat_space_id = $1, 
             google_chat_space_name = $2,
             google_task_list_id = $3,
             google_sync_enabled = true
         WHERE id = $4`,
        [googleSpaceId, googleSpaceName, taskListId, projectId]
      );

      if (memberEmails && memberEmails.length > 0) {
        try {
          const memberResults = await userChatService.addMembersToSpace(auth, googleSpaceId, memberEmails);
          const successCount = memberResults.filter(r => r.success).length;
          console.log(`✅ [GOOGLE SYNC] Added ${successCount}/${memberEmails.length} members to space`);
        } catch (memberError) {
          console.warn('⚠️ [GOOGLE SYNC] Failed to add some members (non-blocking):', memberError.message);
        }

        await this.createTaskListsForMembers(projectId, projectName, memberEmails, userUuid);
      }

      try {
        const appUrl = process.env.APP_URL || 'https://nove.addcomposites.com';
        
        const welcomeText = `🎉 *Welcome to ${projectName}!*\n\n` +
          `This Google Chat Space is now linked to your NOVE project.\n\n` +
          `*How it works:*\n` +
          `• Work packages sync to Google Tasks\n` +
          `• Due dates sync to Calendar Events\n` +
          `• Updates appear here as notifications\n\n` +
          `📋 *Project:* ${projectName}\n` +
          `🔗 *Open Project:* ${appUrl}/projects/${projectUuid}/work-packages\n` +
          (taskListId ? `📝 *Task List:* ${taskListUrl}\n` : '') +
          `\nHappy collaborating! 🚀`;

        await userChatService.sendMessage(auth, googleSpaceId, welcomeText);
        console.log('✅ [GOOGLE SYNC] Sent welcome message to new Chat Space');
      } catch (chatError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to send welcome message:', chatError.message);
      }

      console.log('✅ [GOOGLE SYNC] Auto-setup complete for project:', {
        projectName,
        googleSpaceId,
        taskListId
      });

      return { 
        success: true, 
        googleSpaceId,
        googleSpaceName,
        taskListId,
        taskListUrl
      };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to auto-setup Google sync:', error.message);
      return { success: false, error: error.message };
    }
  }

  async createTaskListsForMembers(projectId, projectName, memberEmails, creatorUuid) {
    console.log(`📋 [GOOGLE SYNC] Creating task lists for ${memberEmails.length} project members`);
    
    try {
      const usersResult = await this.pool.query(
        `SELECT user_uuid, email, google_access_token, google_refresh_token
         FROM users 
         WHERE (email = ANY($1) OR personal_email = ANY($1))
           AND status = 'ACTIVE'
           AND google_access_token IS NOT NULL
           AND user_uuid != $2`,
        [memberEmails, creatorUuid]
      );

      const membersWithGoogle = usersResult.rows;
      console.log(`📋 [GOOGLE SYNC] Found ${membersWithGoogle.length} members with Google credentials`);

      const results = [];
      for (const member of membersWithGoogle) {
        try {
          const memberAuth = this.createOAuthClient(member);
          const GoogleTasksService = require('./googleTasksService');
          const tasksService = new GoogleTasksService(memberAuth);
          
          const taskListTitle = projectName;
          const taskList = await tasksService.createTaskList(taskListTitle);
          
          const taskListUrl = `https://tasks.google.com/embed/list/${encodeURIComponent(taskList.id)}`;
          
          await this.pool.query(
            `INSERT INTO op_member_task_lists (project_id, user_uuid, google_task_list_id, google_task_list_url)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (project_id, user_uuid) DO UPDATE SET 
               google_task_list_id = EXCLUDED.google_task_list_id,
               google_task_list_url = EXCLUDED.google_task_list_url,
               updated_at = NOW()`,
            [projectId, member.user_uuid, taskList.id, taskListUrl]
          );

          console.log(`✅ [GOOGLE SYNC] Created task list for member: ${member.email}`);
          results.push({ email: member.email, success: true, taskListId: taskList.id });
          
        } catch (memberError) {
          console.warn(`⚠️ [GOOGLE SYNC] Failed to create task list for ${member.email}:`, memberError.message);
          results.push({ email: member.email, success: false, error: memberError.message });
        }
      }

      const successCount = results.filter(r => r.success).length;
      console.log(`📋 [GOOGLE SYNC] Created ${successCount}/${memberEmails.length} member task lists`);
      return results;

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to create member task lists:', error.message);
      return [];
    }
  }

  async unlinkProjectFromGoogleSpace(projectUuid) {
    try {
      await this.pool.query(
        `UPDATE op_projects 
         SET google_chat_space_id = NULL, 
             google_chat_space_name = NULL,
             google_task_list_id = NULL,
             google_sync_enabled = false
         WHERE project_uuid = $1`,
        [projectUuid]
      );

      await this.pool.query(
        `DELETE FROM op_member_task_lists WHERE project_id = (SELECT id FROM op_projects WHERE project_uuid = $1)`,
        [projectUuid]
      );

      console.log('✅ [GOOGLE SYNC] Unlinked project from Google Space:', projectUuid);
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to unlink project from space:', error.message);
      throw error;
    }
  }

  async toggleProjectSync(projectUuid, enabled) {
    try {
      await this.pool.query(
        `UPDATE op_projects SET google_sync_enabled = $1 WHERE project_uuid = $2`,
        [enabled, projectUuid]
      );

      console.log('✅ [GOOGLE SYNC] Toggled project sync:', { projectUuid, enabled });
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to toggle project sync:', error.message);
      throw error;
    }
  }

  async syncProjectUpdateToGoogleChat(projectUuid, userUuid, updatedFields = {}, oldValues = {}) {
    console.log(`🔄 [GOOGLE SYNC] Syncing project update to Google Chat:`, projectUuid);
    console.log(`📋 [GOOGLE SYNC] Updated fields:`, updatedFields);
    console.log(`📋 [GOOGLE SYNC] Old values:`, oldValues);

    try {
      const projectResult = await this.pool.query(
        `SELECT id, name, description, guidelines, status, is_public, start_date, due_date, 
                google_chat_space_id, google_sync_enabled, project_uuid
         FROM op_projects WHERE project_uuid = $1`,
        [projectUuid]
      );

      if (projectResult.rows.length === 0) {
        console.log('⚠️ [GOOGLE SYNC] Project not found:', projectUuid);
        return { success: false, error: 'Project not found' };
      }

      const project = projectResult.rows[0];

      if (!project.google_sync_enabled || !project.google_chat_space_id) {
        console.log('⏭️ [GOOGLE SYNC] Project has no Google Chat space or sync disabled');
        return { success: true, skipped: true, reason: 'No Chat space or sync disabled' };
      }

      const user = await this.getUserById(userUuid);
      if (!user || !user.google_access_token) {
        console.log('⚠️ [GOOGLE SYNC] User has no Google credentials:', userUuid);
        return { success: true, skipped: true, reason: 'User has no Google credentials' };
      }

      const auth = this.createOAuthClient(user);
      const userChatService = require('./userGoogleChatService');
      const results = { spaceUpdated: false, notificationSent: false };

      // Helper function to normalize values for comparison
      const normalizeValue = (val) => {
        if (val === null || val === undefined) return '';
        if (val instanceof Date) return val.toISOString().split('T')[0];
        if (typeof val === 'string' && val.includes('T')) return val.split('T')[0];
        return String(val);
      };

      // Find actually changed fields by comparing old vs new values
      const actuallyChangedFields = {};
      for (const key of Object.keys(updatedFields)) {
        const newVal = normalizeValue(updatedFields[key]);
        const oldVal = normalizeValue(oldValues[key]);
        
        if (newVal !== oldVal) {
          actuallyChangedFields[key] = updatedFields[key];
          console.log(`🔄 [GOOGLE SYNC] Field "${key}" changed: "${oldVal}" → "${newVal}"`);
        } else {
          console.log(`⏭️ [GOOGLE SYNC] Field "${key}" unchanged: "${newVal}"`);
        }
      }

      console.log(`📊 [GOOGLE SYNC] Actually changed fields:`, Object.keys(actuallyChangedFields));

      // If nothing actually changed, skip the notification
      if (Object.keys(actuallyChangedFields).length === 0) {
        console.log('⏭️ [GOOGLE SYNC] No fields actually changed, skipping notification');
        return { success: true, skipped: true, reason: 'No fields actually changed' };
      }

      // Update Google Chat Space (only if name, description, or guidelines changed)
      try {
        const spaceUpdates = {};
        
        if (actuallyChangedFields.name !== undefined) {
          spaceUpdates.displayName = actuallyChangedFields.name;
        }
        if (actuallyChangedFields.description !== undefined) {
          spaceUpdates.description = actuallyChangedFields.description || '';
        }
        if (actuallyChangedFields.guidelines !== undefined) {
          spaceUpdates.guidelines = actuallyChangedFields.guidelines || '';
        }

        if (Object.keys(spaceUpdates).length > 0) {
          console.log('📝 [GOOGLE SYNC] Updating space with:', spaceUpdates);
          await userChatService.updateSpace(auth, project.google_chat_space_id, spaceUpdates);
          results.spaceUpdated = true;
          console.log('✅ [GOOGLE SYNC] Updated Google Chat Space details');
        }
      } catch (updateError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to update space details:', updateError.message);
        results.spaceUpdateError = updateError.message;
      }

      // Update Google Task Lists for all members (if project name changed)
      if (actuallyChangedFields.name !== undefined) {
        try {
          console.log('📝 [GOOGLE SYNC] Updating task list names for all members...');
          const GoogleTasksService = require('./googleTasksService');
          
          // Get all member task lists for this project
          const taskListsResult = await this.pool.query(
            `SELECT mtl.google_task_list_id, mtl.user_uuid, u.google_access_token, u.google_refresh_token
             FROM op_member_task_lists mtl
             JOIN users u ON mtl.user_uuid = u.user_uuid
             WHERE mtl.project_id = $1 AND mtl.google_task_list_id IS NOT NULL`,
            [project.id]
          );

          results.taskListsUpdated = 0;
          results.taskListUpdateErrors = [];

          for (const taskList of taskListsResult.rows) {
            try {
              if (!taskList.google_access_token) {
                console.log(`⏭️ [GOOGLE SYNC] Skipping task list update for user ${taskList.user_uuid} - no OAuth tokens`);
                continue;
              }

              const memberAuth = this.createOAuthClient({
                google_access_token: taskList.google_access_token,
                google_refresh_token: taskList.google_refresh_token
              });
              
              const tasksService = new GoogleTasksService(memberAuth);
              await tasksService.updateTaskList(taskList.google_task_list_id, actuallyChangedFields.name);
              results.taskListsUpdated++;
              console.log(`✅ [GOOGLE SYNC] Updated task list ${taskList.google_task_list_id} to "${actuallyChangedFields.name}"`);
            } catch (taskListError) {
              console.error(`⚠️ [GOOGLE SYNC] Failed to update task list ${taskList.google_task_list_id}:`, taskListError.message);
              results.taskListUpdateErrors.push({ taskListId: taskList.google_task_list_id, error: taskListError.message });
            }
          }

          console.log(`✅ [GOOGLE SYNC] Updated ${results.taskListsUpdated} task lists`);
        } catch (taskListsError) {
          console.error('⚠️ [GOOGLE SYNC] Failed to update task lists:', taskListsError.message);
          results.taskListsError = taskListsError.message;
        }
      }

      // Build notification message with only actually changed fields and their values
      try {
        const appUrl = process.env.APP_URL || 'https://nove.addcomposites.com';
        const userName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'Unknown';
        
        const fieldLabels = {
          name: 'Name',
          description: 'Description',
          guidelines: 'Guidelines',
          status: 'Status',
          is_public: 'Visibility',
          start_date: 'Start Date',
          due_date: 'Due Date'
        };
        
        // Format each changed field with its new value
        const changedFieldsDetails = Object.keys(actuallyChangedFields)
          .map(key => {
            const label = fieldLabels[key] || key;
            let newValue = actuallyChangedFields[key];
            
            // Format specific field values for display
            if (key === 'is_public') {
              newValue = newValue ? 'Public' : 'Private';
            } else if (key === 'start_date' || key === 'due_date') {
              newValue = newValue ? normalizeValue(newValue) : 'Not set';
            } else if (key === 'description' || key === 'guidelines') {
              // Truncate long text
              newValue = newValue && newValue.length > 50 ? newValue.substring(0, 50) + '...' : (newValue || 'Empty');
            }
            
            return `• *${label}:* ${newValue}`;
          })
          .join('\n');

        const messageText = 
          `✏️ *Project Updated*\n\n` +
          `📁 *Project:* ${project.name}\n\n` +
          `📝 *Changes:*\n${changedFieldsDetails}\n\n` +
          `👤 *Updated by:* ${userName}\n\n` +
          `🔗 *View in NOVE:* ${appUrl}/openProjects/${projectUuid}/overview`;

        await userChatService.sendMessage(auth, project.google_chat_space_id, messageText);
        results.notificationSent = true;
        console.log('✅ [GOOGLE SYNC] Sent project update notification to Chat Space');
      } catch (chatError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to send update notification:', chatError.message);
        results.notificationError = chatError.message;
      }

      console.log('✅ [GOOGLE SYNC] Project update sync complete:', results);
      return { success: true, results };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to sync project update:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete all Google resources associated with a project
   * This includes the Google Chat Space and all member Google Task Lists
   * @param {string} projectUuid - Project UUID
   * @param {string} userUuid - User UUID (must have permissions to delete)
   * @returns {Promise<Object>} Deletion results
   */
  async deleteProjectGoogleResources(projectUuid, userUuid) {
    console.log(`🗑️ [GOOGLE SYNC] Deleting Google resources for project: ${projectUuid}`);

    try {
      // Get project details
      const projectResult = await this.pool.query(
        `SELECT id, name, google_chat_space_id, google_sync_enabled
         FROM op_projects WHERE project_uuid = $1`,
        [projectUuid]
      );

      if (projectResult.rows.length === 0) {
        console.log('⚠️ [GOOGLE SYNC] Project not found:', projectUuid);
        return { success: false, error: 'Project not found' };
      }

      const project = projectResult.rows[0];
      const results = {
        spaceDeleted: false,
        taskListsDeleted: 0,
        taskListDeleteErrors: []
      };

      // Get user's OAuth credentials
      const user = await this.getUserById(userUuid);
      if (!user || !user.google_access_token) {
        console.log('⚠️ [GOOGLE SYNC] User has no Google credentials, skipping Google resource deletion');
        return { success: true, skipped: true, reason: 'User has no Google credentials' };
      }

      const auth = this.createOAuthClient(user);
      const userChatService = require('./userGoogleChatService');
      const GoogleTasksService = require('./googleTasksService');

      // Delete Google Chat Space (if exists)
      if (project.google_chat_space_id) {
        try {
          console.log(`🗑️ [GOOGLE SYNC] Deleting Google Chat Space: ${project.google_chat_space_id}`);
          await userChatService.deleteSpace(auth, project.google_chat_space_id);
          results.spaceDeleted = true;
          console.log('✅ [GOOGLE SYNC] Google Chat Space deleted');
        } catch (spaceError) {
          console.error('⚠️ [GOOGLE SYNC] Failed to delete Chat Space:', spaceError.message);
          results.spaceDeleteError = spaceError.message;
        }
      }

      // Delete all member Google Task Lists
      try {
        const taskListsResult = await this.pool.query(
          `SELECT mtl.google_task_list_id, mtl.user_uuid, u.google_access_token, u.google_refresh_token
           FROM op_member_task_lists mtl
           JOIN users u ON mtl.user_uuid = u.user_uuid
           WHERE mtl.project_id = $1 AND mtl.google_task_list_id IS NOT NULL`,
          [project.id]
        );

        console.log(`🗑️ [GOOGLE SYNC] Found ${taskListsResult.rows.length} task lists to delete`);

        for (const taskList of taskListsResult.rows) {
          try {
            if (!taskList.google_access_token) {
              console.log(`⏭️ [GOOGLE SYNC] Skipping task list deletion for user ${taskList.user_uuid} - no OAuth tokens`);
              continue;
            }

            const memberAuth = this.createOAuthClient({
              google_access_token: taskList.google_access_token,
              google_refresh_token: taskList.google_refresh_token
            });

            const tasksService = new GoogleTasksService(memberAuth);
            await tasksService.deleteTaskList(taskList.google_task_list_id);
            results.taskListsDeleted++;
            console.log(`✅ [GOOGLE SYNC] Deleted task list: ${taskList.google_task_list_id}`);
          } catch (taskListError) {
            console.error(`⚠️ [GOOGLE SYNC] Failed to delete task list ${taskList.google_task_list_id}:`, taskListError.message);
            results.taskListDeleteErrors.push({ taskListId: taskList.google_task_list_id, error: taskListError.message });
          }
        }

        console.log(`✅ [GOOGLE SYNC] Deleted ${results.taskListsDeleted} task lists`);
      } catch (taskListsError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to query task lists:', taskListsError.message);
        results.taskListsQueryError = taskListsError.message;
      }

      console.log('✅ [GOOGLE SYNC] Project Google resources deletion complete:', results);
      return { success: true, results };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to delete project Google resources:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get project's Google sync info for confirmation dialog
   * @param {string} projectUuid - Project UUID
   * @returns {Promise<Object>} Google sync info
   */
  async getProjectGoogleSyncInfo(projectUuid) {
    try {
      const projectResult = await this.pool.query(
        `SELECT id, name, google_chat_space_id, google_chat_space_name, google_sync_enabled
         FROM op_projects WHERE project_uuid = $1`,
        [projectUuid]
      );

      if (projectResult.rows.length === 0) {
        return { success: false, error: 'Project not found' };
      }

      const project = projectResult.rows[0];

      // Count member task lists
      const taskListsResult = await this.pool.query(
        `SELECT COUNT(*) as count FROM op_member_task_lists 
         WHERE project_id = $1 AND google_task_list_id IS NOT NULL`,
        [project.id]
      );

      return {
        success: true,
        hasGoogleSync: project.google_sync_enabled,
        hasChatSpace: !!project.google_chat_space_id,
        chatSpaceName: project.google_chat_space_name,
        chatSpaceId: project.google_chat_space_id,
        taskListCount: parseInt(taskListsResult.rows[0]?.count || 0)
      };
    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to get project sync info:', error.message);
      return { success: false, error: error.message };
    }
  }

  async syncGoogleTaskToWorkPackage(googleTask, projectIdOrUuid, userUuid) {
    console.log(`🔄 [GOOGLE SYNC] Syncing Google Task to Work Package:`, googleTask.id);

    try {
      let projectId = projectIdOrUuid;
      if (typeof projectIdOrUuid === 'string' && projectIdOrUuid.includes('-')) {
        const projectResult = await this.pool.query(
          'SELECT id FROM op_projects WHERE project_uuid = $1',
          [projectIdOrUuid]
        );
        if (projectResult.rows.length === 0) {
          return { success: false, error: 'Project not found' };
        }
        projectId = projectResult.rows[0].id;
      }

      const existingResult = await this.pool.query(
        `SELECT * FROM google_space_task_mapping WHERE google_task_id = $1`,
        [googleTask.id]
      );

      if (existingResult.rows.length > 0) {
        const existing = existingResult.rows[0];
        await this.updateWorkPackageFromTask(existing.work_package_id, googleTask);
        return { success: true, action: 'updated', workPackageId: existing.work_package_id };
      }

      const defaultStatusResult = await this.pool.query(
        `SELECT id FROM op_statuses WHERE is_default = true ORDER BY position LIMIT 1`
      );
      const defaultStatusId = defaultStatusResult.rows[0]?.id || 1;

      const defaultTypeResult = await this.pool.query(
        `SELECT id FROM op_types WHERE name = 'Task' OR is_default = true ORDER BY position LIMIT 1`
      );
      const defaultTypeId = defaultTypeResult.rows[0]?.id || 1;

      const wpResult = await this.pool.query(
        `INSERT INTO op_work_packages (
          project_id, subject, description, status_id, type_id, author_uuid,
          google_task_id, google_task_list_id, google_sync_enabled, last_google_sync_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, NOW())
        RETURNING *`,
        [
          projectId,
          this.extractTaskTitle(googleTask.title || 'Untitled Task'),
          googleTask.notes || '',
          googleTask.status === 'completed' ? await this.getClosedStatusId() : defaultStatusId,
          defaultTypeId,
          userUuid,
          googleTask.id,
          googleTask.taskListId || '@default',
        ]
      );

      const workPackage = wpResult.rows[0];

      try {
        await this.pool.query(
          `INSERT INTO google_space_task_mapping (google_space_id, google_task_id, work_package_id, project_id)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (google_space_id, google_task_id) DO UPDATE SET work_package_id = $3, updated_at = NOW()`,
          [googleTask.spaceId || 'default', googleTask.id, workPackage.id, projectId]
        );
      } catch (mappingError) {
        console.error('⚠️ [GOOGLE SYNC] Failed to create task mapping:', mappingError.message);
      }

      await this.logSync('work_package', workPackage.id, 'task', googleTask.id, 'pull', 'success');

      console.log('✅ [GOOGLE SYNC] Created Work Package from Google Task:', workPackage.id);
      return { success: true, action: 'created', workPackageId: workPackage.id, workPackage };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to sync Google Task to Work Package:', error.message);
      try {
        await this.logSync('work_package', null, 'task', googleTask.id, 'pull', 'failed', null, error.message);
      } catch (logError) {
        console.error('❌ [GOOGLE SYNC] Failed to log sync error:', logError.message);
      }
      return { success: false, error: error.message };
    }
  }

  async updateWorkPackageFromTask(workPackageId, googleTask) {
    try {
      const statusId = googleTask.status === 'completed' 
        ? await this.getClosedStatusId() 
        : await this.getOpenStatusId();

      await this.pool.query(
        `UPDATE op_work_packages 
         SET subject = $1, description = $2, status_id = $3, 
             due_date = $4, last_google_sync_at = NOW()
         WHERE id = $5`,
        [
          this.extractTaskTitle(googleTask.title),
          googleTask.notes || '',
          statusId,
          googleTask.due ? new Date(googleTask.due) : null,
          workPackageId,
        ]
      );

      console.log('✅ [GOOGLE SYNC] Updated Work Package from Google Task:', workPackageId);
      return { success: true };

    } catch (error) {
      console.error('❌ [GOOGLE SYNC] Failed to update Work Package from Task:', error.message);
      throw error;
    }
  }

  async getClosedStatusId() {
    const result = await this.pool.query(
      `SELECT id FROM op_statuses WHERE is_closed = true ORDER BY position LIMIT 1`
    );
    return result.rows[0]?.id || 1;
  }

  async getOpenStatusId() {
    const result = await this.pool.query(
      `SELECT id FROM op_statuses WHERE is_closed = false AND is_default = true ORDER BY position LIMIT 1`
    );
    return result.rows[0]?.id || 1;
  }

  extractTaskTitle(title) {
    const match = title.match(/^\[.*?\]\s*(.+)$/);
    return match ? match[1] : title;
  }

  formatTaskNotes(workPackage) {
    let notes = workPackage.description || '';
    
    // Add time slot info if available
    if (workPackage.start_time && workPackage.end_time) {
      const startTime = workPackage.start_time.substring(0, 5); // HH:MM
      const endTime = workPackage.end_time.substring(0, 5); // HH:MM
      notes += `\n\n⏰ Scheduled: ${startTime} - ${endTime}`;
    }
    
    notes += `\n\n---\nNOVE Work Package: ${workPackage.wp_uuid}`;
    if (workPackage.assigned_to_uuid) {
      notes += `\nAssigned to: ${workPackage.assigned_to_name || 'Someone'}`;
    }
    return notes.trim();
  }

  formatCalendarDescription(workPackage) {
    let desc = workPackage.description || '';
    desc += `\n\n---\nNOVE Work Package: ${workPackage.wp_uuid}`;
    desc += `\nProject: ${workPackage.project_name}`;
    return desc.trim();
  }

  async getSyncStatus(projectUuid) {
    const result = await this.pool.query(
      `SELECT google_chat_space_id, google_chat_space_name, google_task_list_id, google_sync_enabled
       FROM op_projects WHERE project_uuid = $1`,
      [projectUuid]
    );
    
    if (result.rows.length === 0) {
      return null;
    }

    const project = result.rows[0];
    
    const recentSyncs = await this.pool.query(
      `SELECT * FROM google_sync_log 
       WHERE entity_type = 'work_package' 
       AND entity_id IN (SELECT id FROM op_work_packages WHERE project_id = (SELECT id FROM op_projects WHERE project_uuid = $1))
       ORDER BY created_at DESC LIMIT 10`,
      [projectUuid]
    );

    return {
      isLinked: !!project.google_chat_space_id,
      syncEnabled: project.google_sync_enabled,
      googleChatSpaceId: project.google_chat_space_id,
      googleChatSpaceName: project.google_chat_space_name,
      googleTaskListId: project.google_task_list_id,
      recentSyncs: recentSyncs.rows,
    };
  }
}

module.exports = new GoogleSyncService();
