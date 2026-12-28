import { createSlice, nanoid } from "@reduxjs/toolkit";
import { addProfileReducers, initialProfileRequests } from "../profile/profileThunks.js";

import {
  registerUser,
  loginUser,
  logoutUser,
  restoreSession,
  resetWorkspace,
} from "./authThunks.js";

const initialState = {
  user: null,
  profile: initialProfileRequests(),
  sessionId: null,
  isAuthenticated: false,
  loading: false,
  error: null,

  initialized: false,
  initializing: false,
  sessionError: null,
};

const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    setCredentials: {
      prepare: (user) => ({ payload: user, meta: { sessionId: nanoid() } }),
      reducer: (_, action) => ({
        ...initialState,
        user: action.payload,
        sessionId: action.meta.sessionId,
        isAuthenticated: true,
        initialized: true,
      }),
    },

    clearCredentials: () => ({
      ...initialState,
      initialized: true,
    }),

    setAuthLoading: (state, action) => {
      state.loading = action.payload;
    },

    setAuthError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },

    clearAuthError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    addProfileReducers(builder);
    builder

      // REGISTER

      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })

      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Registration failed";
      })

      // LOGIN

      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(loginUser.fulfilled, (state, action) => {
        state.profile = initialProfileRequests();
        state.sessionId = action.meta.requestId;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
        state.error = null;
        state.initialized = true;
        state.sessionError = null;
      })

      .addCase(loginUser.rejected, (state, action) => {
        state.profile = initialProfileRequests();
        state.sessionId = null;
        state.user = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.error = action.payload || "Login failed";
      })

      // LOGOUT

      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(logoutUser.fulfilled, () => ({
        ...initialState,
        initialized: true,
      }))

      .addCase(logoutUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Logout failed";
      })

      // SESSION RESTORATION

      .addCase(restoreSession.pending, (state, action) => {
        state.sessionId = action.meta.requestId;
        state.profile = initialProfileRequests();
        state.initializing = true;
        state.sessionError = null;
      })

      .addCase(restoreSession.fulfilled, (state, action) => {
        if (state.sessionId !== action.meta.requestId) return;
        if (!action.payload) state.sessionId = null;
        state.user = action.payload;
        state.isAuthenticated = Boolean(action.payload);
        state.initialized = true;
        state.initializing = false;
        state.sessionError = null;
      })

      .addCase(restoreSession.rejected, (state, action) => {
        if (state.sessionId !== action.meta.requestId) return;
        state.sessionId = null;
        state.user = null;
        state.isAuthenticated = false;
        state.initializing = false;
        state.initialized = false;

        state.sessionError = action.payload || "Unable to verify session";
      });
  },
});

export const {
  setCredentials,
  clearCredentials,
  setAuthLoading,
  setAuthError,
  clearAuthError,
} = authSlice.actions;

export const clearSession = () => (dispatch) => {
  dispatch(clearCredentials());
  dispatch(resetWorkspace());
};

export default authSlice.reducer;
