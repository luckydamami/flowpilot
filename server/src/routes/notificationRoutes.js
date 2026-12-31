import express from "express";

import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../controllers/notificationController.js";

import { protect } from "../middleware/authMiddleware.js";

import {
  validateQuery,
  validateParams,
} from "../middleware/validateMiddleware.js";

import {
  notificationQuerySchema,
  notificationParamsSchema,
} from "../validators/notificationValidator.js";

const router = express.Router();

// Authentication required
router.use(protect);

// Get all notifications
router.get("/", validateQuery(notificationQuerySchema), getNotifications);

// Get unread notification count
router.get("/unread-count", getUnreadCount);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsAsRead);

// Mark single notification as read
router.patch(
  "/:notificationId/read",
  validateParams(notificationParamsSchema),
  markNotificationAsRead,
);

export default router;
