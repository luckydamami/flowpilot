import { createAsyncThunk } from "@reduxjs/toolkit";

import {
  getNotificationsApi,
  getUnreadCountApi,
  markNotificationAsReadApi,
  markAllNotificationsAsReadApi,
} from "../../api/notificationApi.js";

import { getApiErrorMessage } from "../../utils/apiError.js";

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
        notifications,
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

      return response.data.notification;
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to mark notification as read."),
      );
    }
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
);
