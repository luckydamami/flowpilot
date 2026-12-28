import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  getMyProfileApi,
  updateMyProfileApi,
  uploadAvatarApi,
  deleteAvatarApi,
} from "../../api/userApi.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

// Only request state lives here. Profile data belongs to auth.user.
export function initialProfileRequests() {
  return {
    fetch: { requestId: null, error: null, loaded: false },
    name: { requestId: null, error: null },
    avatar: { requestId: null, error: null },
  };
}

function profileRequest(type, key, request) {
  return createAsyncThunk(
    "profile/" + type,
    async (arg, { getState, signal, requestId, rejectWithValue }) => {
      try {
        const user = await request(arg, signal);
        const { auth } = getState();
        if (auth.profile[key].requestId !== requestId || user._id !== auth.user?._id) {
          return rejectWithValue("Your session changed. Please refresh.");
        }

        // Whitelist profile fields and keep independent writes from clobbering each other.
        if (key === "name") return { name: user.name };
        if (key === "avatar") return { avatar: user.avatar };
        return {
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          emailVerificationStatus: user.emailVerificationStatus,
          emailVerifiedAt: user.emailVerifiedAt ?? null,
          createdAt: user.createdAt,
        };
      } catch (error) {
        return rejectWithValue(getApiErrorMessage(error));
      }
    },
    {
      condition: (_, { getState }) => {
        const { user, isAuthenticated, profile } = getState().auth;
        if (!isAuthenticated || !user?._id || profile[key].requestId) return false;
        if (key === "fetch") return !profile.fetch.loaded;
        return profile.fetch.loaded;
      },
    },
  );
}

export const fetchProfile = profileRequest("fetch", "fetch", (_, signal) =>
  getMyProfileApi(signal),
);
export const updateProfile = profileRequest("update", "name", updateMyProfileApi);
export const uploadAvatar = profileRequest("uploadAvatar", "avatar", uploadAvatarApi);
export const deleteAvatar = profileRequest("deleteAvatar", "avatar", (_, signal) =>
  deleteAvatarApi(signal),
);

export function addProfileReducers(builder) {
  for (const [request, key] of [
    [fetchProfile, "fetch"],
    [updateProfile, "name"],
    [uploadAvatar, "avatar"],
    [deleteAvatar, "avatar"],
  ]) {
    builder
      .addCase(request.pending, (state, { meta }) => {
        state.profile[key].requestId = meta.requestId;
        state.profile[key].error = null;
      })
      .addCase(request.fulfilled, (state, { meta, payload }) => {
        const operation = state.profile[key];
        if (operation.requestId !== meta.requestId) return;
        operation.requestId = null;
        if (key === "fetch") operation.loaded = true;
        Object.assign(state.user, payload);
      })
      .addCase(request.rejected, (state, { meta, payload }) => {
        const operation = state.profile[key];
        if (operation.requestId !== meta.requestId) return;
        operation.requestId = null;
        operation.error = meta.aborted ? null : payload || "Profile request failed.";
      });
  }
}
