const express = require("express");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const approvalWorkflowService = require("../../services/approvalWorkflowService");
const notificationEventService = require("../../services/notificationEventService");
const availabilitySyncService = require("../../services/availabilitySyncService");
const { getPool } = require("../../config/pgPool");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Approval Workflow service is running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/pending/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const requests = await approvalWorkflowService.getPendingApprovalsForUser(userUuid);

    res.json(createApiResponse(true, { requests, count: requests.length }));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error fetching pending approvals:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/my-requests/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { status, limit, offset } = req.query;

    const requests = await approvalWorkflowService.getApprovalRequestsForRequester(
      userUuid,
      { status, limit: parseInt(limit) || 50, offset: parseInt(offset) || 0 }
    );

    res.json(createApiResponse(true, { requests, count: requests.length }));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error fetching my requests:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/stats/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const stats = await approvalWorkflowService.getApprovalStats(userUuid);

    res.json(createApiResponse(true, stats));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error fetching stats:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/request/:requestUuid", async (req, res) => {
  try {
    const { requestUuid } = req.params;
    const request = await approvalWorkflowService.getApprovalRequest(requestUuid);

    if (!request) {
      return res.status(404).json(createApiError("NOT_FOUND", "Request not found"));
    }

    res.json(createApiResponse(true, request));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error fetching request:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/request", async (req, res) => {
  try {
    const {
      workPackageId,
      projectId,
      assigneeUuid,
      requesterUuid,
      requesterName,
      conflictType,
      conflictDetails,
      timeoutHours
    } = req.body;

    if (!workPackageId || !assigneeUuid || !requesterUuid || !conflictType) {
      return res.status(400).json(
        createApiError("BAD_REQUEST", "workPackageId, assigneeUuid, requesterUuid, and conflictType are required")
      );
    }

    const request = await approvalWorkflowService.createApprovalRequest({
      workPackageId,
      projectId,
      assigneeUuid,
      requesterUuid,
      conflictType,
      conflictDetails,
      timeoutHours
    });

    await notificationEventService.notifyApprovalRequested(request, {
      name: requesterName || 'Someone'
    });

    res.json(createApiResponse(true, request));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error creating request:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/approve/:requestUuid", async (req, res) => {
  try {
    const { requestUuid } = req.params;
    const { approverUuid, approverName } = req.body;

    if (!approverUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "approverUuid is required"));
    }

    const request = await approvalWorkflowService.approveRequest(requestUuid, approverUuid);

    await notificationEventService.notifyApprovalAccepted(request, {
      name: approverName || 'The assignee'
    });

    const pool = getPool();
    if (request.work_package_id) {
      await pool.query(
        `UPDATE op_work_packages SET assigned_to_uuid = $1, update_ts = NOW() WHERE id = $2`,
        [request.assignee_uuid, request.work_package_id]
      );
    }

    res.json(createApiResponse(true, request));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error approving request:", error);
    
    if (error.message.includes('expired') || error.message.includes('already')) {
      return res.status(400).json(createApiError("BAD_REQUEST", error.message));
    }
    
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/reject/:requestUuid", async (req, res) => {
  try {
    const { requestUuid } = req.params;
    const { rejecterUuid, rejecterName, reason } = req.body;

    if (!rejecterUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "rejecterUuid is required"));
    }

    const request = await approvalWorkflowService.rejectRequest(requestUuid, rejecterUuid, reason);

    await notificationEventService.notifyApprovalRejected(request, {
      name: rejecterName || 'The assignee'
    }, reason);

    res.json(createApiResponse(true, request));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error rejecting request:", error);
    
    if (error.message.includes('expired') || error.message.includes('already')) {
      return res.status(400).json(createApiError("BAD_REQUEST", error.message));
    }
    
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/cancel/:requestUuid", async (req, res) => {
  try {
    const { requestUuid } = req.params;
    const { cancellerUuid } = req.body;

    if (!cancellerUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "cancellerUuid is required"));
    }

    const request = await approvalWorkflowService.cancelRequest(requestUuid, cancellerUuid);

    res.json(createApiResponse(true, request));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error cancelling request:", error);
    
    if (error.message.includes('already')) {
      return res.status(400).json(createApiError("BAD_REQUEST", error.message));
    }
    
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/check-and-request", async (req, res) => {
  try {
    const {
      workPackageId,
      projectId,
      assigneeUuid,
      requesterUuid,
      requesterName,
      startDate,
      dueDate,
      forceAssign = false
    } = req.body;

    if (!assigneeUuid || !workPackageId) {
      return res.status(400).json(
        createApiError("BAD_REQUEST", "assigneeUuid and workPackageId are required")
      );
    }

    const conflicts = await availabilitySyncService.checkAssignmentConflicts(
      assigneeUuid,
      startDate,
      dueDate
    );

    if (conflicts.length === 0 || forceAssign) {
      const pool = getPool();
      await pool.query(
        `UPDATE op_work_packages SET assigned_to_uuid = $1, update_ts = NOW() WHERE id = $2`,
        [assigneeUuid, workPackageId]
      );

      return res.json(createApiResponse(true, {
        assigned: true,
        conflicts: [],
        approvalRequired: false
      }));
    }

    const pool = getPool();
    const rulesResult = await pool.query(`
      SELECT * FROM op_assignment_rules
      WHERE project_id = $1 OR project_id IS NULL
      ORDER BY project_id NULLS LAST
      LIMIT 1
    `, [projectId]);

    const rules = rulesResult.rows[0] || {
      require_approval_for_unavailable: true,
      approval_timeout_hours: 8
    };

    const hasNonWeekendConflicts = conflicts.some(c => c.type !== 'weekend');
    const hasHolidayConflicts = conflicts.some(c => c.type === 'holiday');
    const hasLeaveConflicts = conflicts.some(c => c.type === 'leave');

    if (!rules.require_approval_for_unavailable) {
      const pool = getPool();
      await pool.query(
        `UPDATE op_work_packages SET assigned_to_uuid = $1, update_ts = NOW() WHERE id = $2`,
        [assigneeUuid, workPackageId]
      );

      return res.json(createApiResponse(true, {
        assigned: true,
        conflicts,
        approvalRequired: false,
        warning: 'Assignment made despite conflicts (approval not required by rules)'
      }));
    }

    const conflictType = hasLeaveConflicts ? 'leave' : (hasHolidayConflicts ? 'holiday' : 'weekend');

    const request = await approvalWorkflowService.createApprovalRequest({
      workPackageId,
      projectId,
      assigneeUuid,
      requesterUuid,
      conflictType,
      conflictDetails: { conflicts },
      timeoutHours: rules.approval_timeout_hours
    });

    await notificationEventService.notifyApprovalRequested(request, {
      name: requesterName || 'Someone'
    });

    res.json(createApiResponse(true, {
      assigned: false,
      conflicts,
      approvalRequired: true,
      approvalRequest: request
    }));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error in check-and-request:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/expire-overdue", async (req, res) => {
  try {
    const expired = await approvalWorkflowService.expireAllOverdueRequests();
    res.json(createApiResponse(true, { expiredCount: expired.length, expired }));
  } catch (error) {
    console.error("❌ [APPROVAL WORKFLOW] Error expiring overdue requests:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

module.exports = router;
