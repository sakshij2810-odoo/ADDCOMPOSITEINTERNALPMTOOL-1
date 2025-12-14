const { getPool } = require('../config/pgPool');
const { emitToUser } = require('../utils/socketEmitter');

const EVENT_TYPES = {
  ASSIGNMENT_CONFLICT: 'assignment_conflict',
  APPROVAL_REQUESTED: 'approval_requested',
  APPROVAL_ACCEPTED: 'approval_accepted',
  APPROVAL_REJECTED: 'approval_rejected',
  APPROVAL_EXPIRED: 'approval_expired',
  DEADLINE_WARNING: 'deadline_warning',
  TASK_ASSIGNED: 'task_assigned',
  TASK_UPDATED: 'task_updated'
};

class NotificationEventService {
  constructor() {
    this.pool = null;
  }

  getPool() {
    if (!this.pool) {
      this.pool = getPool();
    }
    return this.pool;
  }

  async createNotification({
    eventType,
    sourceType,
    sourceId,
    sourceUuid,
    recipientUuid,
    title,
    message,
    metadata,
    actionUrl
  }) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      INSERT INTO op_notification_events (
        event_type, source_type, source_id, source_uuid,
        recipient_uuid, title, message, metadata, action_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      eventType,
      sourceType,
      sourceId,
      sourceUuid,
      recipientUuid,
      title,
      message,
      metadata ? JSON.stringify(metadata) : null,
      actionUrl
    ]);

    console.log(`🔔 [NOTIFICATION] Created notification for user: ${recipientUuid}`);
    
    const notification = result.rows[0];
    
    let parsedMetadata = notification.metadata;
    if (typeof parsedMetadata === 'string') {
      try {
        parsedMetadata = JSON.parse(parsedMetadata);
      } catch (e) {
        parsedMetadata = {};
      }
    }
    
    emitToUser(recipientUuid, 'notification:new', {
      notification_uuid: notification.event_uuid,
      event_type: notification.event_type,
      title: notification.title,
      message: notification.message,
      data: parsedMetadata || {},
      is_read: notification.is_read || false,
      created_at: notification.created_at
    });
    
    return notification;
  }

  async getNotificationsForUser(userUuid, options = {}) {
    const pool = this.getPool();
    const { unreadOnly = false, limit = 50, offset = 0, eventTypes } = options;

    let query = `
      SELECT * FROM op_notification_events
      WHERE recipient_uuid = $1
    `;
    const params = [userUuid];

    if (unreadOnly) {
      query += ` AND is_read = false`;
    }

    if (eventTypes && eventTypes.length > 0) {
      params.push(eventTypes);
      query += ` AND event_type = ANY($${params.length})`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  }

  async getUnreadCount(userUuid) {
    const pool = this.getPool();
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM op_notification_events WHERE recipient_uuid = $1 AND is_read = false`,
      [userUuid]
    );
    return parseInt(result.rows[0].count);
  }

  async markAsRead(notificationIds, userUuid) {
    const pool = this.getPool();
    
    if (!Array.isArray(notificationIds)) {
      notificationIds = [notificationIds];
    }

    const result = await pool.query(`
      UPDATE op_notification_events
      SET is_read = true, read_at = NOW()
      WHERE event_uuid = ANY($1) AND recipient_uuid = $2
      RETURNING *
    `, [notificationIds, userUuid]);

    return result.rows;
  }

  async markAllAsRead(userUuid) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      UPDATE op_notification_events
      SET is_read = true, read_at = NOW()
      WHERE recipient_uuid = $1 AND is_read = false
      RETURNING *
    `, [userUuid]);

    console.log(`🔔 [NOTIFICATION] Marked ${result.rows.length} notifications as read for user: ${userUuid}`);
    return result.rows;
  }

  async dismissNotification(notificationId, userUuid) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      UPDATE op_notification_events
      SET is_dismissed = true, dismissed_at = NOW()
      WHERE event_uuid = $1 AND recipient_uuid = $2
      RETURNING *
    `, [notificationId, userUuid]);

    return result.rows[0];
  }

  async deleteNotification(notificationId, userUuid) {
    const pool = this.getPool();
    
    const result = await pool.query(
      `DELETE FROM op_notification_events WHERE event_uuid = $1 AND recipient_uuid = $2 RETURNING *`,
      [notificationId, userUuid]
    );

    return result.rows[0];
  }

  async notifyApprovalRequested(approvalRequest, requesterInfo) {
    return this.createNotification({
      eventType: EVENT_TYPES.APPROVAL_REQUESTED,
      sourceType: 'approval_request',
      sourceId: approvalRequest.id,
      sourceUuid: approvalRequest.request_uuid,
      recipientUuid: approvalRequest.assignee_uuid,
      title: 'Assignment Approval Request',
      message: `${requesterInfo.name} wants to assign you a task despite availability conflicts`,
      metadata: {
        conflictType: approvalRequest.conflict_type,
        conflictDetails: approvalRequest.conflict_details,
        workPackageId: approvalRequest.work_package_id,
        projectId: approvalRequest.project_id
      },
      actionUrl: `/approval-center`
    });
  }

  async notifyApprovalAccepted(approvalRequest, assigneeInfo) {
    return this.createNotification({
      eventType: EVENT_TYPES.APPROVAL_ACCEPTED,
      sourceType: 'approval_request',
      sourceId: approvalRequest.id,
      sourceUuid: approvalRequest.request_uuid,
      recipientUuid: approvalRequest.requester_uuid,
      title: 'Assignment Approved',
      message: `${assigneeInfo.name} approved your assignment request`,
      metadata: {
        workPackageId: approvalRequest.work_package_id,
        projectId: approvalRequest.project_id
      },
      actionUrl: `/work-packages/${approvalRequest.work_package_id}`
    });
  }

  async notifyApprovalRejected(approvalRequest, assigneeInfo, reason) {
    return this.createNotification({
      eventType: EVENT_TYPES.APPROVAL_REJECTED,
      sourceType: 'approval_request',
      sourceId: approvalRequest.id,
      sourceUuid: approvalRequest.request_uuid,
      recipientUuid: approvalRequest.requester_uuid,
      title: 'Assignment Rejected',
      message: `${assigneeInfo.name} rejected your assignment request${reason ? `: ${reason}` : ''}`,
      metadata: {
        workPackageId: approvalRequest.work_package_id,
        projectId: approvalRequest.project_id,
        rejectionReason: reason
      },
      actionUrl: `/work-packages/${approvalRequest.work_package_id}`
    });
  }

  async notifyAssignmentConflict(workPackageId, assigneeUuid, conflicts, requesterInfo) {
    return this.createNotification({
      eventType: EVENT_TYPES.ASSIGNMENT_CONFLICT,
      sourceType: 'work_package',
      sourceId: workPackageId,
      sourceUuid: null,
      recipientUuid: requesterInfo.uuid,
      title: 'Assignment Conflict Detected',
      message: `The assignee has availability conflicts during the task period`,
      metadata: {
        workPackageId,
        assigneeUuid,
        conflicts
      },
      actionUrl: `/work-packages/${workPackageId}`
    });
  }

  async cleanupOldNotifications(daysToKeep = 30) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      DELETE FROM op_notification_events
      WHERE created_at < NOW() - INTERVAL '${daysToKeep} days'
        AND is_read = true
      RETURNING id
    `);

    console.log(`🧹 [NOTIFICATION] Cleaned up ${result.rows.length} old notifications`);
    return result.rows.length;
  }
}

module.exports = new NotificationEventService();
module.exports.EVENT_TYPES = EVENT_TYPES;
