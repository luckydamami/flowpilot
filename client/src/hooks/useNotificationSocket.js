import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import socket from "../config/socket.js";

import { SOCKET_EVENTS } from "../constants/socketEvents.js";

import { syncNotifications } from "../features/notifications/notificationSlice.js";

function useNotificationSocket() {
  const dispatch = useDispatch();

  const { isAuthenticated, initialized, sessionId } = useSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    // Socket configuration unavailable
    if (!socket) return;

    // Connect only for authenticated sessions
    if (!initialized || !isAuthenticated || !sessionId) {
      socket.disconnect();
      return;
    }

    let refreshTimer = null;
    let active = true;

    // ========================================
    // SYNCHRONIZE REDUX NOTIFICATION DATA
    // ========================================

    const scheduleRefresh = () => {
      if (!active || refreshTimer !== null) return;

      refreshTimer = setTimeout(() => {
        refreshTimer = null;

        if (active) {
          dispatch(syncNotifications());
        }
      }, 250);
    };

    // ========================================
    // CONNECTION EVENTS
    // ========================================

    const handleConnect = () => {
      if (import.meta.env.DEV) {
        console.log("[Socket] Connected");
      }

      // Refresh notifications after connection
      // or successful reconnection
      scheduleRefresh();
    };

    const handleDisconnect = (reason) => {
      if (import.meta.env.DEV) {
        console.log("[Socket] Disconnected:", reason);
      }

      // Never force reconnect after server logout
      if (reason === "io server disconnect") {
        clearTimeout(refreshTimer);
        refreshTimer = null;
      }
    };

    const handleConnectError = (error) => {
      if (import.meta.env.DEV) {
        console.error("[Socket] Connection error:", error.message);
      }
    };

    // ========================================
    // NOTIFICATION EVENTS
    // ========================================

    const handleNotificationCreated = (data) => {
      if (!data?.notificationId) return;

      if (import.meta.env.DEV) {
        console.log("[Socket] New notification received");
      }

      scheduleRefresh();
    };

    const handleNotificationRead = (data) => {
      if (!data?.notificationId) return;

      if (import.meta.env.DEV) {
        console.log("[Socket] Notification marked as read");
      }

      scheduleRefresh();
    };

    const handleAllNotificationsRead = (data) => {
      if (!Number.isInteger(data?.modifiedCount)) return;

      if (import.meta.env.DEV) {
        console.log("[Socket] All notifications marked as read");
      }

      scheduleRefresh();
    };

    // ========================================
    // REGISTER EVENT LISTENERS
    // ========================================

    socket.on(SOCKET_EVENTS.CONNECT, handleConnect);

    socket.on(SOCKET_EVENTS.DISCONNECT, handleDisconnect);

    socket.on(SOCKET_EVENTS.CONNECT_ERROR, handleConnectError);

    socket.on(SOCKET_EVENTS.NOTIFICATION_CREATED, handleNotificationCreated);

    socket.on(SOCKET_EVENTS.NOTIFICATION_READ, handleNotificationRead);

    socket.on(SOCKET_EVENTS.NOTIFICATIONS_READ_ALL, handleAllNotificationsRead);

    // ========================================
    // CONNECT SOCKET
    // ========================================

    if (!socket.connected) {
      socket.connect();
    } else {
      scheduleRefresh();
    }

    // ========================================
    // CLEANUP
    // ========================================

    return () => {
      active = false;

      clearTimeout(refreshTimer);

      socket.off(SOCKET_EVENTS.CONNECT, handleConnect);

      socket.off(SOCKET_EVENTS.DISCONNECT, handleDisconnect);

      socket.off(SOCKET_EVENTS.CONNECT_ERROR, handleConnectError);

      socket.off(SOCKET_EVENTS.NOTIFICATION_CREATED, handleNotificationCreated);

      socket.off(SOCKET_EVENTS.NOTIFICATION_READ, handleNotificationRead);

      socket.off(
        SOCKET_EVENTS.NOTIFICATIONS_READ_ALL,
        handleAllNotificationsRead,
      );

      socket.disconnect();
    };
  }, [dispatch, initialized, isAuthenticated, sessionId]);
}

export default useNotificationSocket;
