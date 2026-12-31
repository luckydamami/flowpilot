import { Server } from "socket.io";
import cookieParser from "cookie-parser";

import { socketAuthMiddleware } from "../middleware/socketAuthMiddleware.js";
import { getUserRoom } from "../utils/socketRooms.js";
import {
  scheduleSocketExpiry,
  revalidateSocketSession,
} from "../utils/socketSession.js";

let io = null;

// ========================================
// 1. INITIALIZE SOCKET.IO SERVER
// ========================================

export const initializeSocket = (httpServer, clientUrl) => {
  if (io) return io;

  io = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true,
      methods: ["GET", "POST"],
    },

    allowRequest: (req, callback) => {
      const origin = req.headers.origin;

      const requestUrl = new URL(req.url, "http://localhost");

      const isPolling = requestUrl.searchParams.get("transport") === "polling";

      const trustedOrigin = origin === clientUrl;

      const sameOriginPolling =
        !origin &&
        req.method === "GET" &&
        isPolling &&
        req.headers["sec-fetch-site"] === "same-origin" &&
        req.headers["x-flowpilot-client"] === "web";

      callback(null, trustedOrigin || sameOriginPolling);
    },

    transports: ["polling", "websocket"],

    pingTimeout: 20000,
    pingInterval: 25000,

    maxHttpBufferSize: 100000,

    serveClient: false,
  });

  // ========================================
  // 2. COOKIE PARSING
  // ========================================

  io.engine.use(cookieParser());

  // ========================================
  // 3. SOCKET AUTHENTICATION
  // ========================================

  io.use(socketAuthMiddleware);

  // ========================================
  // 4. AUTHENTICATED SOCKET CONNECTION
  // ========================================

  io.on("connection", async (socket) => {
    try {
      const { userId, sessionRoom } = socket.data;
      if (!sessionRoom) {
        socket.disconnect(true);
        return;
      }

      scheduleSocketExpiry(socket);
      if (!socket.connected) return;

      const userRoom = getUserRoom(userId);
      const pendingRoom = `pending:${userRoom}`;

      // Allow logout and password changes to reach pending connections.
      await socket.join([sessionRoom, pendingRoom]);
      if (!socket.connected) return;

      const isValid = await revalidateSocketSession(socket);
      if (!isValid || !socket.connected) {
        socket.disconnect(true);
        return;
      }

      // Only verified sockets receive user notifications.
      await socket.join(userRoom);
      await socket.leave(pendingRoom);
      if (!socket.connected) return;

      // Development logging
      if (process.env.NODE_ENV !== "production") {
        console.log("Socket connected to private user room");

        socket.on("disconnect", (reason) => {
          console.log("Socket disconnected:", reason);
        });
      }
    } catch (error) {
      console.error("Socket room initialization failed", {
        error: error.name,
      });

      socket.disconnect(true);
    }
  });

  console.log("Socket.IO server initialized");

  return io;
};

// ========================================
// 5. ACCESS SOCKET.IO INSTANCE
// ========================================

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO server is not initialized");
  }

  return io;
};
