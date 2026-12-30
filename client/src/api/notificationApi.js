import axiosInstance from "./axiosInstance.js";
import { API_ENDPOINTS } from "./endpoints.js";

const NOTIFICATIONS = API_ENDPOINTS.NOTIFICATIONS;

// Fetch notifications with pagination and filters
export const getNotificationsApi = async (params = {}, signal) => {
  const response = await axiosInstance.get(NOTIFICATIONS.BASE, {
    params,
    signal,
  });

  return response.data;
};

// Fetch unread notification count
export const getUnreadCountApi = async (signal) => {
  const response = await axiosInstance.get(NOTIFICATIONS.UNREAD_COUNT, {
    signal,
  });

  return response.data;
};

// Mark single notification as read
export const markNotificationAsReadApi = async (notificationId, signal) => {
  const response = await axiosInstance.patch(
    NOTIFICATIONS.MARK_AS_READ(notificationId),
    {},
    { signal },
  );

  return response.data;
};

// Mark all notifications as read
export const markAllNotificationsAsReadApi = async (signal) => {
  const response = await axiosInstance.patch(
    NOTIFICATIONS.MARK_ALL_AS_READ,
    {},
    { signal },
  );

  return response.data;
};
