import { createSlice } from "@reduxjs/toolkit";

import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "./notificationThunks.js";

const listState = {
  notifications: [],
  pagination: null,
  status: "all",
  loading: false,
  error: null,
  listRequestId: null,
  listVersion: 0,
};

const initialState = {
  ...listState,
  history: { ...listState, page: 1 },
  unreadCount: 0,
  countLoading: false,
  markAllLoading: false,

  countError: null,
  mutationError: null,

  countRequestId: null,
  markAllRequestId: null,
  pendingReads: {},

  refreshVersion: 0,
};

// The original top-level list belongs to the dropdown.
const listFor = (state, action) =>
  action.meta.arg?.view === "history" ? state.history : state;

function refreshList(list) {
  list.listRequestId = null;
  list.listVersion += 1;
  list.notifications = [];
  list.pagination = null;
  list.error = null;
  list.loading = false;
}

function refreshCount(state) {
  state.countRequestId = null;
  state.countLoading = false;
  state.refreshVersion += 1;
}

const notificationSlice = createSlice({
  name: "notifications",

  initialState,

  reducers: {
    resetNotifications: () => initialState,

    requestCountRefresh: (state) => {
      if (!state.countLoading) state.refreshVersion += 1;
    },

    changeHistoryQuery: (state, { payload }) => {
      const history = state.history;
      history.status = payload.status ?? history.status;
      history.page = payload.page ?? 1;
      refreshList(history);
    },

    // Synchronize notification data after socket events
    syncNotifications: (state) => {
      // Invalidate outdated requests
      state.listRequestId = null;
      state.history.listRequestId = null;
      state.countRequestId = null;

      // Reset loading states
      state.loading = false;
      state.history.loading = false;
      state.countLoading = false;

      // Trigger fresh API requests
      state.listVersion += 1;
      state.history.listVersion += 1;
      state.refreshVersion += 1;
    },
    clearNotificationErrors: (state) => {
      state.error = null;
      state.countError = null;
      state.mutationError = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // Session boundaries also cover account switches without an explicit logout.
      .addCase("auth/setCredentials", () => initialState)
      .addCase("auth/clearCredentials", () => initialState)
      .addCase("auth/login/fulfilled", () => initialState)
      .addCase("auth/login/rejected", () => initialState)
      .addCase("auth/restoreSession/pending", () => initialState)
      .addCase("auth/logout/fulfilled", () => initialState)

      // FETCH NOTIFICATIONS

      .addCase(fetchNotifications.pending, (state, action) => {
        const list = listFor(state, action);
        list.loading = true;
        list.error = null;
        list.listRequestId = action.meta.requestId;
      })

      .addCase(fetchNotifications.fulfilled, (state, action) => {
        const list = listFor(state, action);
        if (list.listRequestId !== action.meta.requestId) return;

        const { notifications, pagination, status } = action.payload;
        if (action.meta.arg?.view === "history") {
          const lastPage = Math.max(1, pagination.totalPages);
          list.page = Math.min(pagination.page, lastPage);
          if (list.page !== pagination.page) {
            refreshList(list);
            return;
          }
        }

        // Prevent duplicate notifications
        list.notifications = Array.from(
          new Map(notifications.map((item) => [item._id, item])).values(),
        );

        list.pagination = pagination;
        list.status = status;
        list.loading = false;
        list.listRequestId = null;
      })

      .addCase(fetchNotifications.rejected, (state, action) => {
        const list = listFor(state, action);
        if (list.listRequestId !== action.meta.requestId) return;

        list.loading = false;
        list.listRequestId = null;

        if (!action.meta.aborted) {
          list.error = action.payload || "Failed to fetch notifications.";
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

        let wasUnread = false;
        for (const list of [state, state.history]) {
          const item = list.notifications.find((entry) => entry._id === id);
          if (item && !item.readAt) wasUnread = true;

          // A filtered page can gain or lose rows, including off-page rows.
          if (list.loading || list.status !== "all") {
            if (
              list.status === "unread" &&
              item &&
              list.notifications.length === 1 &&
              list.page > 1
            ) {
              list.page -= 1;
            }
            refreshList(list);
          } else if (item) {
            item.readAt = action.payload.readAt;
          }
        }
        if (wasUnread) state.unreadCount = Math.max(0, state.unreadCount - 1);
        refreshCount(state);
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

        // The bulk endpoint returns a count, not timestamps.
        if (state.history.status === "unread") state.history.page = 1;
        refreshList(state);
        refreshList(state.history);
        refreshCount(state);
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

export const {
  resetNotifications,
  clearNotificationErrors,
  changeHistoryQuery,
  requestCountRefresh,
  syncNotifications,
} = notificationSlice.actions;

export default notificationSlice.reducer;
