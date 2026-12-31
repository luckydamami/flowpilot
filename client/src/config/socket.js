import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL?.trim();

const isProduction = import.meta.env.PROD;

const socket = SOCKET_URL
  ? io(SOCKET_URL, {
      autoConnect: false,
      withCredentials: true,

      path: "/socket.io",

      transports: isProduction ? ["polling"] : ["polling", "websocket"],

      upgrade: !isProduction,

      extraHeaders: {
        "X-FlowPilot-Client": "web",
      },

      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,

      timeout: 15000,
      randomizationFactor: 0.5,
    })
  : null;

if (!socket && import.meta.env.DEV) {
  console.warn("VITE_SOCKET_URL is not configured.");
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    socket?.disconnect();
  });
}

export default socket;
