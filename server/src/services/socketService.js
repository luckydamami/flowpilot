import { getIO } from "../config/socket.js";
import { getUserRoom, getSessionRoom } from "../utils/socketRooms.js";
import { SOCKET_EVENTS } from "../constants/socketEvents.js";

// ========================================
// 1. EMIT EVENT TO PRIVATE USER ROOM
// ========================================

const emitToUser = (userId, event, payload) => {
  try {
    const io = getIO();

    const room = getUserRoom(userId);

    io.to(room).emit(event, payload);

    return true;
  } catch (error) {
    // Socket failure must not interrupt database operations
    if (process.env.NODE_ENV !== "test") {
      console.error("Socket event emission failed", {
        event,
        error: error.name,
      });
    }

    return false;
  }
};

// ========================================
// 2. NEW NOTIFICATION EVENT
// ========================================

export const emitNotificationCreated = (notification) => {
  return emitToUser(
    notification.recipientId,
    SOCKET_EVENTS.NOTIFICATION_CREATED,
    {
      notificationId: String(notification._id),
    },
  );
};

// ========================================
// 3. BULK NOTIFICATION EVENTS
// ========================================

export const emitBulkNotificationsCreated = (notifications) => {
  if (!Array.isArray(notifications)) return;

  for (const notification of notifications) {
    emitNotificationCreated(notification);
  }
};

// ========================================
// 4. SINGLE NOTIFICATION READ EVENT
// ========================================

export const emitNotificationRead = (notification) => {
  return emitToUser(notification.recipientId, SOCKET_EVENTS.NOTIFICATION_READ, {
    notificationId: String(notification._id),
    readAt: notification.readAt,
  });
};

// ========================================
// 5. ALL NOTIFICATIONS READ EVENT
// ========================================

export const emitAllNotificationsRead = (userId, modifiedCount) => {
  return emitToUser(userId, SOCKET_EVENTS.NOTIFICATIONS_READ_ALL, {
    modifiedCount,
  });
};

// ========================================
// 6. DISCONNECT CURRENT LOGIN SESSION
// ========================================

export const disconnectSocketSession = (token) => {
  if (!token) return;

  try {
    const io = getIO();

    const sessionRoom = getSessionRoom(token);

    io.in(sessionRoom).disconnectSockets(true);
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.error("Socket session disconnect failed", {
        error: error.name,
      });
    }
  }
};

// ========================================
// 7. DISCONNECT INVALIDATED USER SESSIONS
// ========================================

export const disconnectInvalidatedSessions = async (
  userId,
  currentSessionVersion,
) => {
  try {
    const io = getIO();

    const userRoom = getUserRoom(userId);

    // Include sockets that are still revalidating their session.
    const sockets = await io
      .in(userRoom)
      .in(`pending:${userRoom}`)
      .fetchSockets();

    for (const socket of sockets) {
      const socketVersion = socket.data.sessionVersion;

      if (
        !Number.isSafeInteger(socketVersion) ||
        socketVersion < currentSessionVersion
      ) {
        socket.disconnect(true);
      }
    }
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.error("Socket session invalidation failed", {
        error: error.name,
      });
    }
  }
};
