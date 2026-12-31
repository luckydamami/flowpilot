import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import {
  emitNotificationCreated,
  emitBulkNotificationsCreated,
  emitNotificationRead,
  emitAllNotificationsRead,
} from "./socketService.js";
import { NOTIFICATION_TYPES } from "../constants/notificationConstants.js";

// ========================================
// 1. HELPER FUNCTIONS
// ========================================

const sameId = (firstId, secondId) => {
  return String(firstId).toLowerCase() === String(secondId).toLowerCase();
};

const validateObjectId = (id, fieldName) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, `Invalid ${fieldName}`);
  }
};

// ========================================
// 2. PREPARE NOTIFICATION DATA
// ========================================

const prepareNotification = ({
  recipientId,
  actorId,
  type,
  title,
  message,
  projectId,
  taskId = null,
  commentId = null,
}) => {
  validateObjectId(recipientId, "recipient ID");
  validateObjectId(actorId, "actor ID");
  validateObjectId(projectId, "project ID");

  if (taskId !== null) {
    validateObjectId(taskId, "task ID");
  }

  if (commentId !== null) {
    validateObjectId(commentId, "comment ID");
  }

  if (!Object.values(NOTIFICATION_TYPES).includes(type)) {
    throw new ApiError(400, "Invalid notification type");
  }

  if (typeof title !== "string" || !title.trim()) {
    throw new ApiError(400, "Notification title is required");
  }

  if (typeof message !== "string" || !message.trim()) {
    throw new ApiError(400, "Notification message is required");
  }

  if (title.trim().length > 150) {
    throw new ApiError(400, "Notification title is too long");
  }

  if (message.trim().length > 500) {
    throw new ApiError(400, "Notification message is too long");
  }

  // Prevent self-notifications
  if (sameId(recipientId, actorId)) {
    return null;
  }

  return {
    recipientId,
    actorId,
    type,
    title: title.trim(),
    message: message.trim(),
    projectId,
    taskId,
    commentId,
    readAt: null,
  };
};

// ========================================
// 3. CREATE SINGLE NOTIFICATION
// ========================================

export const createNotificationService = async (data) => {
  const notificationData = prepareNotification(data);

  if (!notificationData) {
    return null;
  }

  const notification = await Notification.create(notificationData);

  // Emit real-time notification
  emitNotificationCreated(notification);

  return notification;
};

// ========================================
// 4. CREATE MULTIPLE NOTIFICATIONS
// ========================================

export const createBulkNotificationsService = async ({
  recipientIds,
  actorId,
  type,
  title,
  message,
  projectId,
  taskId = null,
  commentId = null,
}) => {
  if (!Array.isArray(recipientIds)) {
    throw new ApiError(400, "Recipient IDs must be an array");
  }

  if (recipientIds.length === 0) {
    return [];
  }

  // Validate recipients before inserting
  recipientIds.forEach((id) => {
    validateObjectId(id, "recipient ID");
  });

  // Remove duplicate recipients
  const uniqueRecipients = [
    ...new Set(recipientIds.map((id) => String(id).toLowerCase())),
  ];

  const notifications = uniqueRecipients
    .map((recipientId) =>
      prepareNotification({
        recipientId,
        actorId,
        type,
        title,
        message,
        projectId,
        taskId,
        commentId,
      }),
    )
    .filter(Boolean);

  if (notifications.length === 0) {
    return [];
  }

  const createdNotifications = await Notification.insertMany(notifications);

  // Emit notifications to individual recipients
  emitBulkNotificationsCreated(createdNotifications);

  return createdNotifications;
};

// ========================================
// 5. GET USER NOTIFICATIONS
// ========================================

export const getNotificationsService = async (userId, query = {}) => {
  validateObjectId(userId, "user ID");

  const { page = 1, limit = 10, status = "all" } = query;

  const skip = (page - 1) * limit;

  const filter = {
    recipientId: userId,
  };

  // Filter notifications by read status
  if (status === "read") {
    filter.readAt = { $ne: null };
  }

  if (status === "unread") {
    filter.readAt = null;
  }

  // Fetch notifications and total count
  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .populate("actorId", "name avatar")
      .select("-__v")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Notification.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    notifications,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};
// ========================================
// 6. GET UNREAD NOTIFICATION COUNT
// ========================================

export const getUnreadCountService = async (userId) => {
  validateObjectId(userId, "user ID");

  const unreadCount = await Notification.countDocuments({
    recipientId: userId,
    readAt: null,
  });

  return { unreadCount };
};

// ========================================
// 7. MARK SINGLE NOTIFICATION AS READ
// ========================================

export const markNotificationAsReadService = async (notificationId, userId) => {
  validateObjectId(notificationId, "notification ID");
  validateObjectId(userId, "user ID");

  const filter = {
    _id: notificationId,
    recipientId: userId,
  };

  // Update only unread notifications
  let notification = await Notification.findOneAndUpdate(
    {
      ...filter,
      readAt: null,
    },
    {
      $set: {
        readAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    },
  )
    .populate("actorId", "name avatar")
    .select("-__v")
    .lean();

  // Emit only when notification changes to read
  if (notification) {
    emitNotificationRead(notification);

    return notification;
  }

  // Preserve original read timestamp
  notification = await Notification.findOne(filter)
    .populate("actorId", "name avatar")
    .select("-__v")
    .lean();

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  return notification;
};

// ========================================
// 8. MARK ALL NOTIFICATIONS AS READ
// ========================================

export const markAllNotificationsAsReadService = async (userId) => {
  validateObjectId(userId, "user ID");

  const result = await Notification.updateMany(
    {
      recipientId: userId,
      readAt: null,
    },
    {
      $set: {
        readAt: new Date(),
      },
    },
  );

  // Emit only when notifications were updated
  if (result.modifiedCount > 0) {
    emitAllNotificationsRead(userId, result.modifiedCount);
  }

  return {
    modifiedCount: result.modifiedCount,
  };
};
