const express = require("express");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const notificationEventService = require("../../services/notificationEventService");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Notification Events service is running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/user/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const { unreadOnly, limit, offset, eventTypes } = req.query;

    const notifications = await notificationEventService.getNotificationsForUser(
      userUuid,
      {
        unreadOnly: unreadOnly === 'true',
        limit: parseInt(limit) || 50,
        offset: parseInt(offset) || 0,
        eventTypes: eventTypes ? eventTypes.split(',') : undefined
      }
    );

    const unreadCount = await notificationEventService.getUnreadCount(userUuid);

    res.json(createApiResponse(true, { 
      notifications, 
      count: notifications.length,
      unreadCount 
    }));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error fetching notifications:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/unread-count/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;
    const count = await notificationEventService.getUnreadCount(userUuid);

    res.json(createApiResponse(true, { unreadCount: count }));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error fetching unread count:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/mark-read", async (req, res) => {
  try {
    const { userUuid, notificationIds } = req.body;

    if (!userUuid || !notificationIds) {
      return res.status(400).json(
        createApiError("BAD_REQUEST", "userUuid and notificationIds are required")
      );
    }

    const updated = await notificationEventService.markAsRead(notificationIds, userUuid);

    res.json(createApiResponse(true, { 
      marked: updated.length,
      notifications: updated 
    }));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error marking as read:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/mark-all-read/:userUuid", async (req, res) => {
  try {
    const { userUuid } = req.params;

    const updated = await notificationEventService.markAllAsRead(userUuid);

    res.json(createApiResponse(true, { 
      marked: updated.length 
    }));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error marking all as read:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/dismiss/:notificationId", async (req, res) => {
  try {
    const { notificationId } = req.params;
    const { userUuid } = req.body;

    if (!userUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "userUuid is required"));
    }

    const dismissed = await notificationEventService.dismissNotification(notificationId, userUuid);

    if (!dismissed) {
      return res.status(404).json(createApiError("NOT_FOUND", "Notification not found"));
    }

    res.json(createApiResponse(true, dismissed));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error dismissing notification:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.delete("/:notificationId", async (req, res) => {
  try {
    const { notificationId } = req.params;
    const { userUuid } = req.query;

    if (!userUuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "userUuid is required"));
    }

    const deleted = await notificationEventService.deleteNotification(notificationId, userUuid);

    if (!deleted) {
      return res.status(404).json(createApiError("NOT_FOUND", "Notification not found"));
    }

    res.json(createApiResponse(true, { deleted: true }));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error deleting notification:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/cleanup", async (req, res) => {
  try {
    const { daysToKeep } = req.body;
    const cleaned = await notificationEventService.cleanupOldNotifications(daysToKeep || 30);

    res.json(createApiResponse(true, { cleanedCount: cleaned }));
  } catch (error) {
    console.error("❌ [NOTIFICATIONS] Error cleaning up notifications:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

module.exports = router;
