const { google } = require('googleapis');

class GoogleCalendarService {
  constructor(auth) {
    this.calendar = google.calendar({ version: 'v3', auth });
  }

  async listCalendars(pageSize = 100, pageToken = null) {
    try {
      const params = { maxResults: pageSize };
      if (pageToken) {
        params.pageToken = pageToken;
      }

      const response = await this.calendar.calendarList.list(params);
      console.log(`📅 [GOOGLE CALENDAR] Listed ${response.data.items?.length || 0} calendars`);
      
      return {
        calendars: response.data.items || [],
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error listing calendars:', error.message);
      throw error;
    }
  }

  async getCalendar(calendarId) {
    try {
      const response = await this.calendar.calendarList.get({
        calendarId: calendarId
      });
      console.log(`✅ [GOOGLE CALENDAR] Retrieved calendar: ${response.data.summary}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error getting calendar:', error.message);
      throw error;
    }
  }

  async listEvents(calendarId, options = {}) {
    try {
      const params = {
        calendarId: calendarId,
        singleEvents: options.singleEvents ?? true,
        orderBy: options.orderBy || 'startTime',
        maxResults: options.maxResults ?? 100
      };

      if (options.timeMin) {
        params.timeMin = new Date(options.timeMin).toISOString();
      }

      if (options.timeMax) {
        params.timeMax = new Date(options.timeMax).toISOString();
      }

      if (options.q) {
        params.q = options.q;
      }

      if (options.pageToken) {
        params.pageToken = options.pageToken;
      }

      if (options.updatedMin) {
        params.updatedMin = new Date(options.updatedMin).toISOString();
      }

      if (options.showDeleted !== undefined) {
        params.showDeleted = options.showDeleted;
      }

      const response = await this.calendar.events.list(params);
      console.log(`📅 [GOOGLE CALENDAR] Listed ${response.data.items?.length || 0} events`);
      
      return {
        events: response.data.items || [],
        nextPageToken: response.data.nextPageToken,
        nextSyncToken: response.data.nextSyncToken
      };
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error listing events:', error.message);
      throw error;
    }
  }

  async getEvent(calendarId, eventId) {
    try {
      const response = await this.calendar.events.get({
        calendarId: calendarId,
        eventId: eventId
      });
      console.log(`✅ [GOOGLE CALENDAR] Retrieved event: ${response.data.summary}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error getting event:', error.message);
      throw error;
    }
  }

  async createEvent(calendarId, event) {
    try {
      const eventBody = {
        summary: event.summary,
        description: event.description || null,
        location: event.location || null,
        colorId: event.colorId || null
      };

      if (event.startDate && event.endDate) {
        eventBody.start = { date: event.startDate };
        eventBody.end = { date: event.endDate };
      } else if (event.startDateTime && event.endDateTime) {
        eventBody.start = { 
          dateTime: new Date(event.startDateTime).toISOString(),
          timeZone: event.timeZone || 'UTC'
        };
        eventBody.end = { 
          dateTime: new Date(event.endDateTime).toISOString(),
          timeZone: event.timeZone || 'UTC'
        };
      } else if (event.start && event.end) {
        eventBody.start = event.start;
        eventBody.end = event.end;
      }

      if (event.attendees && event.attendees.length > 0) {
        eventBody.attendees = event.attendees.map(attendee => {
          if (typeof attendee === 'string') {
            return { email: attendee };
          }
          return attendee;
        });
      }

      if (event.reminders) {
        eventBody.reminders = event.reminders;
      }

      if (event.recurrence) {
        eventBody.recurrence = event.recurrence;
      }

      if (event.extendedProperties) {
        eventBody.extendedProperties = event.extendedProperties;
      }

      if (event.conferenceData) {
        eventBody.conferenceData = event.conferenceData;
      }

      const params = {
        calendarId: calendarId,
        requestBody: eventBody
      };

      if (event.sendUpdates) {
        params.sendUpdates = event.sendUpdates;
      }

      if (event.conferenceDataVersion) {
        params.conferenceDataVersion = event.conferenceDataVersion;
      }

      const response = await this.calendar.events.insert(params);
      console.log(`✅ [GOOGLE CALENDAR] Created event: ${response.data.summary}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error creating event:', error.message);
      throw error;
    }
  }

  async updateEvent(calendarId, eventId, updates) {
    try {
      const existingEvent = await this.getEvent(calendarId, eventId);
      
      const eventBody = {
        summary: updates.summary ?? existingEvent.summary,
        description: updates.description !== undefined ? updates.description : existingEvent.description,
        location: updates.location !== undefined ? updates.location : existingEvent.location,
        colorId: updates.colorId !== undefined ? updates.colorId : existingEvent.colorId
      };

      if (updates.startDate && updates.endDate) {
        eventBody.start = { date: updates.startDate };
        eventBody.end = { date: updates.endDate };
      } else if (updates.startDateTime && updates.endDateTime) {
        eventBody.start = { 
          dateTime: new Date(updates.startDateTime).toISOString(),
          timeZone: updates.timeZone || existingEvent.start?.timeZone || 'UTC'
        };
        eventBody.end = { 
          dateTime: new Date(updates.endDateTime).toISOString(),
          timeZone: updates.timeZone || existingEvent.end?.timeZone || 'UTC'
        };
      } else if (updates.start && updates.end) {
        eventBody.start = updates.start;
        eventBody.end = updates.end;
      } else {
        eventBody.start = existingEvent.start;
        eventBody.end = existingEvent.end;
      }

      if (updates.attendees) {
        eventBody.attendees = updates.attendees.map(attendee => {
          if (typeof attendee === 'string') {
            return { email: attendee };
          }
          return attendee;
        });
      } else if (existingEvent.attendees) {
        eventBody.attendees = existingEvent.attendees;
      }

      if (updates.reminders !== undefined) {
        eventBody.reminders = updates.reminders;
      } else if (existingEvent.reminders) {
        eventBody.reminders = existingEvent.reminders;
      }

      if (updates.extendedProperties) {
        eventBody.extendedProperties = {
          ...existingEvent.extendedProperties,
          ...updates.extendedProperties
        };
      } else if (existingEvent.extendedProperties) {
        eventBody.extendedProperties = existingEvent.extendedProperties;
      }

      const params = {
        calendarId: calendarId,
        eventId: eventId,
        requestBody: eventBody
      };

      if (updates.sendUpdates) {
        params.sendUpdates = updates.sendUpdates;
      }

      const response = await this.calendar.events.update(params);
      console.log(`✅ [GOOGLE CALENDAR] Updated event: ${response.data.summary}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error updating event:', error.message);
      throw error;
    }
  }

  async patchEvent(calendarId, eventId, patch) {
    try {
      const params = {
        calendarId: calendarId,
        eventId: eventId,
        requestBody: patch
      };

      if (patch.sendUpdates) {
        params.sendUpdates = patch.sendUpdates;
        delete patch.sendUpdates;
      }

      const response = await this.calendar.events.patch(params);
      console.log(`✅ [GOOGLE CALENDAR] Patched event: ${response.data.summary}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error patching event:', error.message);
      throw error;
    }
  }

  async deleteEvent(calendarId, eventId, sendUpdates = 'none') {
    try {
      await this.calendar.events.delete({
        calendarId: calendarId,
        eventId: eventId,
        sendUpdates: sendUpdates
      });
      console.log(`✅ [GOOGLE CALENDAR] Deleted event: ${eventId}`);
      return true;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error deleting event:', error.message);
      throw error;
    }
  }

  async moveEvent(calendarId, eventId, destinationCalendarId, sendUpdates = 'none') {
    try {
      const response = await this.calendar.events.move({
        calendarId: calendarId,
        eventId: eventId,
        destination: destinationCalendarId,
        sendUpdates: sendUpdates
      });
      console.log(`✅ [GOOGLE CALENDAR] Moved event to: ${destinationCalendarId}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error moving event:', error.message);
      throw error;
    }
  }

  async quickAddEvent(calendarId, text, sendUpdates = 'none') {
    try {
      const response = await this.calendar.events.quickAdd({
        calendarId: calendarId,
        text: text,
        sendUpdates: sendUpdates
      });
      console.log(`✅ [GOOGLE CALENDAR] Quick added event: ${response.data.summary}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error quick adding event:', error.message);
      throw error;
    }
  }

  async getFreeBusy(timeMin, timeMax, items) {
    try {
      const response = await this.calendar.freebusy.query({
        requestBody: {
          timeMin: new Date(timeMin).toISOString(),
          timeMax: new Date(timeMax).toISOString(),
          items: items.map(item => {
            if (typeof item === 'string') {
              return { id: item };
            }
            return item;
          })
        }
      });
      console.log(`✅ [GOOGLE CALENDAR] Retrieved free/busy info`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error getting free/busy:', error.message);
      throw error;
    }
  }

  async watchEvents(calendarId, webhookUrl, channelId, expiration = null) {
    try {
      const requestBody = {
        id: channelId,
        type: 'web_hook',
        address: webhookUrl
      };

      if (expiration) {
        requestBody.expiration = new Date(expiration).getTime();
      }

      const response = await this.calendar.events.watch({
        calendarId: calendarId,
        requestBody: requestBody
      });
      console.log(`✅ [GOOGLE CALENDAR] Set up webhook watch for calendar: ${calendarId}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error setting up webhook:', error.message);
      throw error;
    }
  }

  async stopWatch(channelId, resourceId) {
    try {
      await this.calendar.channels.stop({
        requestBody: {
          id: channelId,
          resourceId: resourceId
        }
      });
      console.log(`✅ [GOOGLE CALENDAR] Stopped webhook watch`);
      return true;
    } catch (error) {
      console.error('❌ [GOOGLE CALENDAR] Error stopping webhook:', error.message);
      throw error;
    }
  }

  async createWorkPackageEvent(calendarId, workPackage, projectName, appUrl) {
    const event = {
      summary: `[${projectName}] ${workPackage.subject}`,
      description: workPackage.description || `Work Package from NOVE\n\nView in NOVE: ${appUrl}/workpackages/${workPackage.wp_uuid}`,
      extendedProperties: {
        private: {
          nove_wp_uuid: workPackage.wp_uuid,
          nove_project_uuid: workPackage.project_uuid,
          nove_entity_type: 'work_package'
        }
      }
    };

    if (workPackage.start_date && workPackage.due_date) {
      event.startDate = workPackage.start_date;
      event.endDate = workPackage.due_date;
    } else if (workPackage.due_date) {
      event.startDate = workPackage.due_date;
      event.endDate = workPackage.due_date;
    }

    if (workPackage.assigned_to_email) {
      event.attendees = [workPackage.assigned_to_email];
    }

    const priorityColors = {
      'Immediate': '11',
      'High': '4',
      'Normal': '9',
      'Low': '7'
    };
    if (workPackage.priority_name && priorityColors[workPackage.priority_name]) {
      event.colorId = priorityColors[workPackage.priority_name];
    }

    return await this.createEvent(calendarId, event);
  }

  async updateWorkPackageEvent(calendarId, eventId, workPackage, projectName) {
    const updates = {
      summary: `[${projectName}] ${workPackage.subject}`,
      description: workPackage.description
    };

    if (workPackage.start_date && workPackage.due_date) {
      updates.startDate = workPackage.start_date;
      updates.endDate = workPackage.due_date;
    } else if (workPackage.due_date) {
      updates.startDate = workPackage.due_date;
      updates.endDate = workPackage.due_date;
    }

    if (workPackage.assigned_to_email) {
      updates.attendees = [workPackage.assigned_to_email];
    }

    const priorityColors = {
      'Immediate': '11',
      'High': '4',
      'Normal': '9',
      'Low': '7'
    };
    if (workPackage.priority_name && priorityColors[workPackage.priority_name]) {
      updates.colorId = priorityColors[workPackage.priority_name];
    }

    return await this.updateEvent(calendarId, eventId, updates);
  }
}

module.exports = GoogleCalendarService;
