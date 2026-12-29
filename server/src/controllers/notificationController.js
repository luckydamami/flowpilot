import asyncHandler from "../utils/asyncHandler.js";

import {
  getNotificationsService,
  getUnreadCountService,
  markNotificationAsReadService,
  markAllNotificationsAsReadService,
} from "../services/notificationService.js";

// ========================================
// 1. GET USER NOTIFICATIONS
// ========================================

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await getNotificationsService(
    req.user._id,
    req.validatedQuery,
  );

  res.status(200).json({
    success: true,
    message: "Notifications fetched successfully",
    data: result,
  });
});

// ========================================
// 2. GET UNREAD COUNT
// ========================================

export const getUnreadCount = asyncHandler(async (req, res) => {
  const result = await getUnreadCountService(req.user._id);

  res.status(200).json({
    success: true,
    message: "Unread count fetched successfully",
    data: result,
  });
});

// ========================================
// 3. MARK NOTIFICATION AS READ
// ========================================

export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationAsReadService(
    req.validatedParams.notificationId,
    req.user._id,
  );

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: { notification },
  });
});

// ========================================
// 4. MARK ALL NOTIFICATIONS AS READ
// ========================================

export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsAsReadService(req.user._id);

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: result,
  });
});
