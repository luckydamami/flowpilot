import { verifyUserSession } from "../services/sessionService.js";

// Maximum supported Node.js timer delay
const MAX_TIMER_DELAY = 2147483647;

// Automatically disconnect expired socket sessions
export const scheduleSocketExpiry = (socket) => {
  const { expiresAt } = socket.data;

  // Reject missing or invalid expiration
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= 0) {
    socket.disconnect(true);
    return;
  }

  const expirationTime = expiresAt * 1000;

  let expiryTimer = null;

  const checkExpiration = () => {
    if (!socket.connected) return;

    const remainingTime = expirationTime - Date.now();

    // Disconnect expired session
    if (remainingTime <= 0) {
      socket.disconnect(true);
      return;
    }

    // Schedule next expiration check
    expiryTimer = setTimeout(
      checkExpiration,
      Math.min(remainingTime, MAX_TIMER_DELAY),
    );

    expiryTimer.unref();
  };

  // Cleanup timer when socket disconnects
  socket.once("disconnect", () => {
    clearTimeout(expiryTimer);
  });

  checkExpiration();
};

// Revalidate authenticated socket session
export const revalidateSocketSession = async (socket) => {
  try {
    const token = socket.request.cookies?.token;

    const { user, sessionVersion } = await verifyUserSession(token);

    return (
      String(user._id) === socket.data.userId &&
      sessionVersion === socket.data.sessionVersion
    );
  } catch {
    return false;
  }
};
