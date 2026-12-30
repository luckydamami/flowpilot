import { verifyUserSession } from "../services/sessionService.js";
import { getSessionRoom } from "../utils/socketRooms.js";

// Authenticate incoming Socket.IO connections
export const socketAuthMiddleware = async (socket, next) => {
  try {
    // Extract JWT from HTTP-only cookie
    const token = socket.request.cookies?.token;

    // Verify existing user session
    const { user, sessionVersion, expiresAt } = await verifyUserSession(token);

    // Store only required user information
    socket.data.userId = String(user._id);
    socket.data.sessionVersion = sessionVersion;
    socket.data.expiresAt = expiresAt;
    socket.data.sessionRoom = getSessionRoom(token);

    return next();
  } catch {
    // Avoid exposing internal authentication details
    return next(new Error("Authentication failed"));
  }
};
