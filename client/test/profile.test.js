import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { AxiosError } from "axios";
import api, { setupAuthInterceptor } from "../src/api/axiosInstance.js";
import { changePasswordApi } from "../src/api/userApi.js";
import auth, { clearSession, setCredentials } from "../src/features/auth/authSlice.js";
import projects, { setProjects } from "../src/features/projects/projectSlice.js";
import tasks, { setMyTasks, setTasks } from "../src/features/tasks/taskSlice.js";
import members, { setMembers } from "../src/features/members/memberSlice.js";
import comments, { setComments } from "../src/features/comments/commentSlice.js";
import { logoutUser } from "../src/features/auth/authThunks.js";
import { loginUser, registerUser, restoreSession } from "../src/features/auth/authThunks.js";
import {
  deleteAvatar, fetchProfile, updateProfile, uploadAvatar,
} from "../src/features/profile/profileThunks.js";
import { getApiErrorMessage } from "../src/utils/apiError.js";

const user = {
  _id: "one", name: "Alex", email: "alex@example.test", avatar: "",
  emailVerificationStatus: "verified", createdAt: "2025-01-01",
};
const response = (fields = {}) => ({
  data: { success: true, data: { user: { ...user, ...fields } } },
});
const adapter = api.defaults.adapter;
afterEach(() => { api.defaults.adapter = adapter; });

function setup() {
  const actions = [];
  const store = configureStore({
    reducer: { auth, projects, tasks, members, comments },
    middleware: (defaults) => defaults().concat(() => (next) => (action) => {
      actions.push(action);
      return next(action);
    }),
  });
  api.defaults.adapter = async () => response();
  store.dispatch(setCredentials({ ...user, role: "member" }));
  return { ...store, actions, current: () => store.getState().auth };
}

function failure(status, config) {
  return new AxiosError("Request failed", undefined, config, null, { status, data: {} });
}

test("profile fetch deduplicates and ignores a late response after account switch", async () => {
  const { dispatch, current } = setup();
  const pending = Promise.withResolvers();
  api.defaults.adapter = () => pending.promise;
  const first = dispatch(fetchProfile());
  assert.ok((await dispatch(fetchProfile())).meta.condition);
  dispatch(setCredentials({ ...user, _id: "two" }));
  pending.resolve(response({ name: "Old user" }));
  await first;
  assert.equal(current().user._id, "two");
  assert.equal(current().profile.fetch.loaded, false);
  assert.equal(current().profile.fetch.error, null);
});

test("GET retry, cookie authentication and independent out-of-order name/avatar writes", async () => {
  const { dispatch, current } = setup();
  api.defaults.adapter = async () => { throw failure(500); };
  await dispatch(fetchProfile());
  assert.ok(current().profile.fetch.error);
  const name = Promise.withResolvers();
  const calls = [];
  api.defaults.adapter = async (config) => {
    calls.push(config);
    if (config.method === "patch") return name.promise;
    return response(config.method === "put" ? { avatar: "photo" } : {});
  };
  await dispatch(fetchProfile()).unwrap();
  await dispatch(fetchProfile());
  assert.equal(current().profile.fetch.error, null);
  const save = dispatch(updateProfile("Chris"));
  const file = new File(["png"], "test.png", { type: "image/png" });
  await dispatch(uploadAvatar(file)).unwrap();
  assert.ok(current().profile.name.requestId);
  name.resolve(response({ name: "Chris" }));
  await save.unwrap();
  assert.deepEqual(calls.map(c => [c.method, c.url]), [
    ["get", "/users/me"], ["patch", "/users/me"], ["put", "/users/me/avatar"],
  ]);
  assert.ok(calls.every(c => c.withCredentials));
  assert.deepEqual(JSON.parse(calls[1].data), { name: "Chris" });
  assert.deepEqual([...calls[2].data.keys()], ["avatar"]);
  assert.equal(calls[2].data.get("avatar").name, file.name);
  assert.equal(current().user.name, "Chris");
  assert.equal(current().user.avatar, "photo");
  assert.equal(current().user.role, "member");
});

test("avatar replacement, duplicate prevention, failure and removal", async () => {
  const { dispatch, current } = setup();
  await dispatch(fetchProfile());
  const file = new File(["png"], "test.png", { type: "image/png" });
  for (const avatar of ["first", "second"]) {
    api.defaults.adapter = async () => response({ avatar });
    const request = dispatch(uploadAvatar(file));
    assert.ok((await dispatch(deleteAvatar())).meta.condition);
    await request.unwrap();
    assert.equal(current().user.avatar, avatar);
  }
  api.defaults.adapter = async () => { throw failure(413); };
  await dispatch(uploadAvatar(file));
  assert.match(current().profile.avatar.error, /5 MB/);
  assert.equal(current().user.avatar, "second");
  api.defaults.adapter = async ({ method, url }) => {
    assert.equal(method, "delete");
    assert.equal(url, "/users/me/avatar");
    return response();
  };
  await dispatch(deleteAvatar()).unwrap();
  assert.equal(current().user.avatar, "");
  assert.equal(current().profile.avatar.error, null);
});

test("credentials stay out of Redux actions, session restores, password PATCH uses body only", async () => {
  const { dispatch, actions, current } = setup();
  const marker = crypto.randomUUID();
  const credentials = { email: user.email, password: marker };
  api.defaults.adapter = async (config) => {
    if (config.url === "/users/me/password") {
      assert.equal(config.method, "patch");
      assert.equal(Object.keys(JSON.parse(config.data)).length, 3);
      assert.ok(!config.params);
    }
    return response();
  };
  await dispatch(registerUser(credentials)).unwrap();
  await dispatch(loginUser(credentials)).unwrap();
  await dispatch(restoreSession()).unwrap();
  assert.equal(current().user.emailVerificationStatus, "verified");
  assert.equal(current().user.createdAt, user.createdAt);
  await changePasswordApi({ currentPassword: marker, newPassword: marker, confirmPassword: marker });
  dispatch(clearSession());
  assert.equal(current().user, null);
  assert.ok(!JSON.stringify(actions).includes(marker));
  assert.ok(actions.every(action => action.meta?.arg === undefined));
});

test("session cleanup and normal logout both reset populated workspace caches", async () => {
  for (const action of [clearSession, logoutUser]) {
    const { dispatch, getState } = setup();
    const { auth: initialAuth, ...empty } = getState();
    assert.ok(initialAuth.isAuthenticated);
    for (const seed of [setProjects, setTasks, setMyTasks, setMembers, setComments]) {
      dispatch(seed([{ _id: "sample" }]));
    }
    await dispatch(fetchProfile());
    assert.ok(getState().auth.profile.fetch.loaded);
    assert.equal(getState().tasks.myTasks.length, 1);
    await dispatch(action());
    const { auth: signedOut, ...workspace } = getState();
    assert.deepEqual(workspace, empty);
    assert.equal(signedOut.user, null);
    assert.equal(signedOut.profile.fetch.loaded, false);
    assert.equal(signedOut.isAuthenticated, false);
  }
});

test("failed profile writes preserve user data and can be retried", async () => {
  const { dispatch, current } = setup();
  await dispatch(fetchProfile());
  const original = current().user;
  api.defaults.adapter = async () => { throw failure(409); };
  await dispatch(updateProfile("New name"));
  assert.ok(current().profile.name.error);
  assert.equal(current().profile.name.requestId, null);
  assert.equal(current().profile.avatar.error, null);
  assert.equal(current().user, original);
  api.defaults.adapter = async () => response({ name: "New name" });
  await dispatch(updateProfile("New name")).unwrap();
  assert.equal(current().profile.name.error, null);
  assert.equal(current().user.name, "New name");
});

test("session restoration cannot reauthenticate a user after cleanup", async () => {
  const { dispatch, current } = setup();
  const pending = Promise.withResolvers();
  api.defaults.adapter = () => pending.promise;
  const restore = dispatch(restoreSession());
  dispatch(clearSession());
  pending.resolve(response());
  await restore;
  assert.equal(current().user, null);
  assert.equal(current().isAuthenticated, false);
});

test("expired sessions clear once, stale 401s cannot clear a replacement session", async () => {
  const { dispatch, current } = setup();
  let expired = 0;
  const eject = setupAuthInterceptor(() => {
    expired++;
    dispatch(clearSession());
  }, () => current().sessionId);
  try {
    const pending = Promise.withResolvers();
    api.defaults.adapter = async (config) => {
      await pending.promise;
      throw failure(401, config);
    };
    const old = dispatch(fetchProfile());
    dispatch(setCredentials(user));
    pending.resolve();
    await old;
    assert.equal(expired, 0);
    await dispatch(fetchProfile());
    assert.equal(expired, 1);
    assert.equal(current().user, null);
    assert.equal(await dispatch(restoreSession()).unwrap(), null);
    assert.equal(current().initialized, true);
  } finally {
    eject();
  }
});

test("HTTP, timeout and offline failures have actionable messages", () => {
  for (const status of [400, 401, 403, 409, 413, 415, 429, 500]) {
    assert.notEqual(getApiErrorMessage(failure(status), "fallback"), "fallback");
  }
  assert.match(getApiErrorMessage(new AxiosError("", "ETIMEDOUT")), /timed out/);
  assert.match(getApiErrorMessage(new AxiosError("", "ERR_NETWORK")), /connect/);
});
