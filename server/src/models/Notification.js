import mongoose from "mongoose";

import { NOTIFICATION_TYPES } from "../constants/notificationConstants.js";

const notificationSchema = new mongoose.Schema(
  {
    // Notification receiver
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // User who performed the action
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Notification type
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: true,
    },

    // Notification title
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    // Notification message
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    // Related project
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    // Related task
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },

    // Related comment
    commentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
    },

    // Null means unread
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Fetch latest notifications
notificationSchema.index({
  recipientId: 1,
  createdAt: -1,
  _id: -1,
});

// Fetch unread notifications and count
notificationSchema.index({
  recipientId: 1,
  readAt: 1,
  createdAt: -1,
  _id: -1,
});

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
