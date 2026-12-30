import { createSlice } from "@reduxjs/toolkit";

import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "./notificationThunks.js";

const initialState = {
  notifications: [],
  unreadCount: 0,
  pagination: null,
  status: "all",

  loading: false,
  countLoading: false,
  markAllLoading: false,

  error: null,
  countError: null,
  mutationError: null,

  listRequestId: null,
  countRequestId: null,
  markAllRequestId: null,
  pendingReads: {},

  refreshVersion: 0,
};
const invalidateNotificationRequests = (state) => {
  state.listRequestId = null;
  state.countRequestId = null;
  state.loading = false;
  state.countLoading = false;
  state.refreshVersion += 1;
};

const notificationSlice = createSlice({
  name: "notifications",

  initialState,

  reducers: {
    resetNotifications: () => initialState,

    clearNotificationErrors: (state) => {
      state.error = null;
      state.countError = null;
      state.mutationError = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // FETCH NOTIFICATIONS

      .addCase(fetchNotifications.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.listRequestId = action.meta.requestId;
      })

      .addCase(fetchNotifications.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;

        const { notifications, pagination, status } = action.payload;

        // Prevent duplicate notifications
        state.notifications = Array.from(
          new Map(notifications.map((item) => [item._id, item])).values(),
        );

        state.pagination = pagination;
        state.status = status;
        state.loading = false;
        state.listRequestId = null;
      })

      .addCase(fetchNotifications.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.listRequestId = null;

        if (!action.meta.aborted) {
          state.error = action.payload || "Failed to fetch notifications.";
        }
      })

      // FETCH UNREAD COUNT

      .addCase(fetchUnreadCount.pending, (state, action) => {
        state.countLoading = true;
        state.countError = null;
        state.countRequestId = action.meta.requestId;
      })

      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        if (state.countRequestId !== action.meta.requestId) return;

        state.unreadCount = action.payload;
        state.countLoading = false;
        state.countRequestId = null;
      })

      .addCase(fetchUnreadCount.rejected, (state, action) => {
        if (state.countRequestId !== action.meta.requestId) return;

        state.countLoading = false;
        state.countRequestId = null;

        if (!action.meta.aborted) {
          state.countError = action.payload || "Failed to fetch unread count.";
        }
      })

      // MARK SINGLE NOTIFICATION AS READ

      .addCase(markNotificationAsRead.pending, (state, action) => {
        state.pendingReads[action.meta.arg] = action.meta.requestId;
        state.mutationError = null;
      })

      .addCase(markNotificationAsRead.fulfilled, (state, action) => {
        const id = action.meta.arg;

        if (state.pendingReads[id] !== action.meta.requestId) return;

        delete state.pendingReads[id];

        const index = state.notifications.findIndex((item) => item._id === id);

        if (index !== -1) {
          if (!state.notifications[index].readAt) {
            state.unreadCount = Math.max(0, state.unreadCount - 1);
          }

          if (state.status === "unread") {
            state.notifications.splice(index, 1);
          } else {
            state.notifications[index] = action.payload;
          }
        }

        invalidateNotificationRequests(state);
      })

      .addCase(markNotificationAsRead.rejected, (state, action) => {
        const id = action.meta.arg;

        if (state.pendingReads[id] !== action.meta.requestId) return;

        delete state.pendingReads[id];

        if (!action.meta.aborted) {
          state.mutationError = action.payload || "Failed to mark as read.";
        }
      })

      // MARK ALL NOTIFICATIONS AS READ

      .addCase(markAllNotificationsAsRead.pending, (state, action) => {
        state.markAllLoading = true;
        state.mutationError = null;
        state.markAllRequestId = action.meta.requestId;
      })

      .addCase(markAllNotificationsAsRead.fulfilled, (state, action) => {
        if (state.markAllRequestId !== action.meta.requestId) return;

        state.markAllLoading = false;
        state.markAllRequestId = null;
        state.unreadCount = 0;

        if (state.status === "unread") {
          state.notifications = [];
        }

        state.refreshVersion += 1;
      })

      .addCase(markAllNotificationsAsRead.rejected, (state, action) => {
        if (state.markAllRequestId !== action.meta.requestId) return;

        state.markAllLoading = false;
        state.markAllRequestId = null;

        if (!action.meta.aborted) {
          state.mutationError = action.payload || "Failed to mark all as read.";
        }
      });
  },
});

export const { resetNotifications, clearNotificationErrors } =
  notificationSlice.actions;

export default notificationSlice.reducer;
