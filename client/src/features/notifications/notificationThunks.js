import { createAsyncThunk } from "@reduxjs/toolkit";

import {
  getNotificationsApi,
  getUnreadCountApi,
  markNotificationAsReadApi,
  markAllNotificationsAsReadApi,
} from "../../api/notificationApi.js";

import { getApiErrorMessage } from "../../utils/apiError.js";

// Keep only the fields rendered by the two notification views.
function notificationFields({ _id, title, message, type, createdAt, readAt }) {
  return { _id, title, message, type, createdAt, readAt };
}

// Fetch notifications
export const fetchNotifications = createAsyncThunk(
  "notifications/fetchNotifications",

  async (
    { page = 1, limit = 10, status = "all" } = {},
    { rejectWithValue, signal },
  ) => {
    try {
      const response = await getNotificationsApi(
        { page, limit, status },
        signal,
      );

      const { notifications, pagination } = response.data;

      return {
        notifications: notifications.map(notificationFields),
        pagination,
        status,
      };
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to fetch notifications."),
      );
    }
  },
);

// Fetch unread count
export const fetchUnreadCount = createAsyncThunk(
  "notifications/fetchUnreadCount",

  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await getUnreadCountApi(signal);

      return response.data.unreadCount;
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to fetch unread count."),
      );
    }
  },
);

// Mark single notification as read
export const markNotificationAsRead = createAsyncThunk(
  "notifications/markAsRead",

  async (notificationId, { rejectWithValue, signal }) => {
    try {
      const response = await markNotificationAsReadApi(notificationId, signal);

      return notificationFields(response.data.notification);
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to mark notification as read."),
      );
    }
  },
  {
    condition: (id, { getState }) => {
      const { auth, notifications } = getState();
      return auth.isAuthenticated && !notifications.markAllLoading &&
        !notifications.pendingReads[id];
    },
  },
);

// Mark all notifications as read
export const markAllNotificationsAsRead = createAsyncThunk(
  "notifications/markAllAsRead",

  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await markAllNotificationsAsReadApi(signal);

      return response.data.modifiedCount;
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to mark all notifications as read."),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { auth, notifications } = getState();
      return auth.isAuthenticated && !notifications.markAllLoading &&
        Object.keys(notifications.pendingReads).length === 0;
    },
  },
);
