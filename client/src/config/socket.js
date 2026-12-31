import { io } from "socket.io-client";

// ========================================
// 1. SOCKET SERVER URL
// ========================================

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL?.trim();

// ========================================
// 2. SOCKET CLIENT CONFIGURATION
// ========================================

const socket = SOCKET_URL
  ? io(SOCKET_URL, {
      // Connect only after authentication
      autoConnect: false,

      // Support HTTP-only authentication cookies
      withCredentials: true,

      // Supported transports
      transports: ["polling", "websocket"],

      // Automatic reconnection
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,

      // Connection timeout
      timeout: 15000,

      // Prevent excessive simultaneous retries
      randomizationFactor: 0.5,
    })
  : null;

// ========================================
// 3. DEVELOPMENT CONFIGURATION WARNING
// ========================================

if (!socket && import.meta.env.DEV) {
  console.warn("VITE_SOCKET_URL is not configured.");
}

// Cleanup during Vite hot module replacement
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    socket?.disconnect();
  });
}

export default socket;
