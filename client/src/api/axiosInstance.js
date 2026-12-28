import axios from "axios";

const baseURL = import.meta.env?.VITE_API_URL || "/api";

const axiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,

  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// Global unauthorized response handler
export const setupAuthInterceptor = (onUnauthorized, getSessionId) => {
  // A late 401 from an older session must not log out the current user.
  const requestId = axiosInstance.interceptors.request.use((config) => {
    config.sessionId = getSessionId?.();
    return config;
  }, undefined, { synchronous: true });
  const interceptorId = axiosInstance.interceptors.response.use(
    (response) => response,

    (error) => {
      const status = error.response?.status;
      const url = error.config?.url || "";

      // Authentication endpoints handle their own errors
      const isAuthRequest = /(?:^|\/)auth(?:\/|$)/.test(url);

      if (status === 401 && !isAuthRequest && error.config?.sessionId === getSessionId?.()) {
        onUnauthorized();
      }

      return Promise.reject(error);
    },
  );

  // Remove interceptor during cleanup
  return () => {
    axiosInstance.interceptors.request.eject(requestId);
    axiosInstance.interceptors.response.eject(interceptorId);
  };
};

export default axiosInstance;
