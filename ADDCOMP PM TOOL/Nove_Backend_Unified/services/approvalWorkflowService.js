const { getPool } = require('../config/pgPool');

class ApprovalWorkflowService {
  constructor() {
    this.pool = null;
  }

  getPool() {
    if (!this.pool) {
      this.pool = getPool();
    }
    return this.pool;
  }

  async createApprovalRequest({
    workPackageId,
    projectId,
    assigneeUuid,
    requesterUuid,
    conflictType,
    conflictDetails,
    timeoutHours = 8
  }) {
    const pool = this.getPool();
    
    const expiresAt = new Date(Date.now() + timeoutHours * 60 * 60 * 1000);

    const result = await pool.query(`
      INSERT INTO op_assignment_approval_requests (
        work_package_id, project_id, assignee_uuid, requester_uuid,
        conflict_type, conflict_details, expires_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      workPackageId,
      projectId,
      assigneeUuid,
      requesterUuid,
      conflictType,
      JSON.stringify(conflictDetails),
      expiresAt
    ]);

    console.log(`📋 [APPROVAL] Created approval request: ${result.rows[0].request_uuid}`);
    return result.rows[0];
  }

  async getApprovalRequest(requestUuid) {
    const pool = this.getPool();
    const result = await pool.query(
      'SELECT * FROM op_assignment_approval_requests WHERE request_uuid = $1',
      [requestUuid]
    );
    return result.rows[0];
  }

  async getApprovalRequestByWorkPackage(workPackageId, status = 'pending') {
    const pool = this.getPool();
    const result = await pool.query(
      'SELECT * FROM op_assignment_approval_requests WHERE work_package_id = $1 AND status = $2 ORDER BY created_at DESC LIMIT 1',
      [workPackageId, status]
    );
    return result.rows[0];
  }

  async getPendingApprovalsForUser(userUuid) {
    const pool = this.getPool();
    const result = await pool.query(`
      SELECT 
        aar.*,
        wp.subject as work_package_subject,
        wp.wp_uuid as work_package_uuid,
        p.name as project_name,
        p.project_uuid,
        u.first_name as requester_first_name,
        u.last_name as requester_last_name,
        u.profile_url as requester_profile_url
      FROM op_assignment_approval_requests aar
      LEFT JOIN op_work_packages wp ON aar.work_package_id = wp.id
      LEFT JOIN op_projects p ON aar.project_id = p.id
      LEFT JOIN users u ON aar.requester_uuid = u.user_uuid
      WHERE aar.assignee_uuid = $1 AND aar.status = 'pending'
      ORDER BY aar.created_at DESC
    `, [userUuid]);
    return result.rows;
  }

  async getApprovalRequestsForRequester(requesterUuid, options = {}) {
    const pool = this.getPool();
    const { status, limit = 50, offset = 0 } = options;

    let query = `
      SELECT 
        aar.*,
        wp.subject as work_package_subject,
        wp.wp_uuid as work_package_uuid,
        p.name as project_name,
        p.project_uuid,
        u.first_name as assignee_first_name,
        u.last_name as assignee_last_name,
        u.profile_url as assignee_profile_url
      FROM op_assignment_approval_requests aar
      LEFT JOIN op_work_packages wp ON aar.work_package_id = wp.id
      LEFT JOIN op_projects p ON aar.project_id = p.id
      LEFT JOIN users u ON aar.assignee_uuid = u.user_uuid
      WHERE aar.requester_uuid = $1
    `;
    const params = [requesterUuid];

    if (status) {
      params.push(status);
      query += ` AND aar.status = $${params.length}`;
    }

    query += ` ORDER BY aar.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  }

  async approveRequest(requestUuid, approverUuid) {
    const pool = this.getPool();
    
    const request = await this.getApprovalRequest(requestUuid);
    
    if (!request) {
      throw new Error('Approval request not found');
    }

    if (request.status !== 'pending') {
      throw new Error(`Request is already ${request.status}`);
    }

    if (request.expires_at && new Date(request.expires_at) < new Date()) {
      await this.expireRequest(requestUuid);
      throw new Error('Request has expired');
    }

    const result = await pool.query(`
      UPDATE op_assignment_approval_requests
      SET status = 'approved', approved_by_uuid = $2, approved_at = NOW(), updated_at = NOW()
      WHERE request_uuid = $1
      RETURNING *
    `, [requestUuid, approverUuid]);

    console.log(`✅ [APPROVAL] Request approved: ${requestUuid}`);
    return result.rows[0];
  }

  async rejectRequest(requestUuid, rejecterUuid, reason = null) {
    const pool = this.getPool();
    
    const request = await this.getApprovalRequest(requestUuid);
    
    if (!request) {
      throw new Error('Approval request not found');
    }

    if (request.status !== 'pending') {
      throw new Error(`Request is already ${request.status}`);
    }

    const result = await pool.query(`
      UPDATE op_assignment_approval_requests
      SET status = 'rejected', rejected_by_uuid = $2, rejected_at = NOW(), rejection_reason = $3, updated_at = NOW()
      WHERE request_uuid = $1
      RETURNING *
    `, [requestUuid, rejecterUuid, reason]);

    console.log(`❌ [APPROVAL] Request rejected: ${requestUuid}`);
    return result.rows[0];
  }

  async cancelRequest(requestUuid, cancellerUuid) {
    const pool = this.getPool();
    
    const request = await this.getApprovalRequest(requestUuid);
    
    if (!request) {
      throw new Error('Approval request not found');
    }

    if (request.status !== 'pending') {
      throw new Error(`Request is already ${request.status}`);
    }

    const result = await pool.query(`
      UPDATE op_assignment_approval_requests
      SET status = 'cancelled', cancelled_by_uuid = $2, cancelled_at = NOW(), updated_at = NOW()
      WHERE request_uuid = $1
      RETURNING *
    `, [requestUuid, cancellerUuid]);

    console.log(`🚫 [APPROVAL] Request cancelled: ${requestUuid}`);
    return result.rows[0];
  }

  async expireRequest(requestUuid) {
    const pool = this.getPool();
    
    const result = await pool.query(`
      UPDATE op_assignment_approval_requests
      SET status = 'expired', updated_at = NOW()
      WHERE request_uuid = $1 AND status = 'pending'
      RETURNING *
    `, [requestUuid]);

    if (result.rows.length > 0) {
      console.log(`⏰ [APPROVAL] Request expired: ${requestUuid}`);
    }
    return result.rows[0];
  }

  async expireAllOverdueRequests() {
    const pool = this.getPool();
    
    const result = await pool.query(`
      UPDATE op_assignment_approval_requests
      SET status = 'expired', updated_at = NOW()
      WHERE status = 'pending' AND expires_at < NOW()
      RETURNING *
    `);

    if (result.rows.length > 0) {
      console.log(`⏰ [APPROVAL] Expired ${result.rows.length} overdue requests`);
    }
    return result.rows;
  }

  async getApprovalStats(userUuid) {
    const pool = this.getPool();
    
    const pendingAsAssignee = await pool.query(
      `SELECT COUNT(*) as count FROM op_assignment_approval_requests WHERE assignee_uuid = $1 AND status = 'pending'`,
      [userUuid]
    );

    const pendingAsRequester = await pool.query(
      `SELECT COUNT(*) as count FROM op_assignment_approval_requests WHERE requester_uuid = $1 AND status = 'pending'`,
      [userUuid]
    );

    const recentApproved = await pool.query(
      `SELECT COUNT(*) as count FROM op_assignment_approval_requests 
       WHERE assignee_uuid = $1 AND status = 'approved' AND approved_at > NOW() - INTERVAL '7 days'`,
      [userUuid]
    );

    const recentRejected = await pool.query(
      `SELECT COUNT(*) as count FROM op_assignment_approval_requests 
       WHERE assignee_uuid = $1 AND status = 'rejected' AND rejected_at > NOW() - INTERVAL '7 days'`,
      [userUuid]
    );

    return {
      pendingAsAssignee: parseInt(pendingAsAssignee.rows[0].count),
      pendingAsRequester: parseInt(pendingAsRequester.rows[0].count),
      recentApproved: parseInt(recentApproved.rows[0].count),
      recentRejected: parseInt(recentRejected.rows[0].count)
    };
  }
}

module.exports = new ApprovalWorkflowService();
