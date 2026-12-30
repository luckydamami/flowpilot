export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
    VERIFY_EMAIL: "/auth/verify-email",
    RESEND_VERIFICATION: "/auth/resend-verification",
  },

  USERS: {
    ME: "/users/me",
    AVATAR: "/users/me/avatar",
    PASSWORD: "/users/me/password",
  },

  PROJECTS: {
    BASE: "/projects",

    BY_ID: (projectId) => `/projects/${projectId}`,
  },

  TASKS: {
    BASE: (projectId) => `/projects/${projectId}/tasks`,

    BY_ID: (projectId, taskId) => `/projects/${projectId}/tasks/${taskId}`,

    STATS: (projectId) => `/projects/${projectId}/tasks/stats`,

    ASSIGN: (projectId, taskId) =>
      `/projects/${projectId}/tasks/${taskId}/assign`,

    STATUS: (projectId, taskId) =>
      `/projects/${projectId}/tasks/${taskId}/status`,

    MY_TASKS: "/tasks/my-tasks",
  },

  MEMBERS: {
    BASE: (projectId) => `/projects/${projectId}/members`,

    BY_ID: (projectId, memberId) =>
      `/projects/${projectId}/members/${memberId}`,

    ROLE: (projectId, memberId) =>
      `/projects/${projectId}/members/${memberId}/role`,
  },

  COMMENTS: {
    BASE: (projectId, taskId) =>
      `/projects/${projectId}/tasks/${taskId}/comments`,

    BY_ID: (projectId, taskId, commentId) =>
      `/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
  },
  NOTIFICATIONS: {
    BASE: "/notifications",

    UNREAD_COUNT: "/notifications/unread-count",

    MARK_AS_READ: (notificationId) => `/notifications/${notificationId}/read`,

    MARK_ALL_AS_READ: "/notifications/read-all",
  },
};
