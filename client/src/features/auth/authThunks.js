import { createAsyncThunk } from "@reduxjs/toolkit";

import {
  registerApi,
  loginApi,
  logoutApi,
  getMeApi,
} from "../../api/authApi.js";

import { getApiErrorMessage } from "../../utils/apiError.js";

import { resetProjects } from "../projects/projectSlice.js";
import { resetTasks } from "../tasks/taskSlice.js";
import { resetMembers } from "../members/memberSlice.js";
import { resetComments } from "../comments/commentSlice.js";
import { resetNotifications } from "../notifications/notificationSlice.js";

async function readSession() {
  const response = await getMeApi();
  const user = response.data?.user || response.data || response.user;
  if (!user || !(user._id || user.id)) {
    throw new Error("Invalid user response from server.");
  }

  return {
    _id: user._id || user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || "",
    role: user.role,
    emailVerificationStatus: user.emailVerificationStatus,
    emailVerifiedAt: user.emailVerifiedAt ?? null,
    createdAt: user.createdAt,
  };
}

// Bind credentials in a per-request closure. RTK copies thunk arguments into
// meta.arg, so the dispatched thunk itself must receive no arguments.
function credentialRequest(type, request) {
  const bind = (credentials) =>
    createAsyncThunk(type, async (_, { rejectWithValue }) => {
      try {
        return await request(credentials);
      } catch (error) {
        return rejectWithValue(getApiErrorMessage(error));
      }
    });

  // Keep the same lifecycle action creators and dispatch(...).unwrap() API.
  return Object.assign((credentials) => bind(credentials)(), bind());
}

export const registerUser = credentialRequest("auth/register", registerApi);
export const loginUser = credentialRequest(
  "auth/login",
  async (credentials) => {
    await loginApi(credentials);
    return readSession();
  },
);

export const resetWorkspace = () => (dispatch) => {
  dispatch(resetProjects());
  dispatch(resetTasks());
  dispatch(resetMembers());
  dispatch(resetComments());
  dispatch(resetNotifications());
};

// Logout user
export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      await logoutApi();

      dispatch(resetWorkspace());

      return true;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

// Restore authenticated session
export const restoreSession = createAsyncThunk(
  "auth/restoreSession",

  async (_, { rejectWithValue }) => {
    try {
      return await readSession();
    } catch (error) {
      // No valid authentication session
      if (error.response?.status === 401) {
        return null;
      }

      // Network or server error
      return rejectWithValue(getApiErrorMessage(error));
    }
  },

  {
    condition: (_, { getState }) => {
      return !getState().auth.initializing;
    },
  },
);
