import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import api from "../src/api/axiosInstance.js";
import auth, { clearSession, setCredentials } from "../src/features/auth/authSlice.js";
import notifications, { changeHistoryQuery } from "../src/features/notifications/notificationSlice.js";
import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../src/features/notifications/notificationThunks.js";

const original = api.defaults.adapter;
afterEach(() => { api.defaults.adapter = original; });

const stamp = "2026-12-24T10:10:00.000Z";
const item = (id, readAt = null) => ({
  _id: String(id), title: "Task assigned", type: "task_assigned", message: "Update",
  createdAt: "2026-12-23T12:00:00.000Z", readAt, recipientId: "private",
});
const reply = (data) => ({ data: { success: true, data } });
const page = (rows, total = rows.length, current = 1) => reply({
  notifications: rows,
  pagination: { page: current, total, limit: 10, totalPages: Math.ceil(total / 10) },
});

function setup(adapter) {
  api.defaults.adapter = adapter;
  const store = configureStore({ reducer: { auth, notifications } });
  const { dispatch, getState } = store;
  dispatch(setCredentials({ _id: "first" }));
  return {
    dispatch,
    state: () => getState().notifications,
    history: (params = {}) => dispatch(fetchNotifications({ view: "history", ...params })),
  };
}

test("dropdown and history retain separate pagination, filters and request IDs", async () => {
  const slow = Promise.withResolvers();
  const calls = [];
  const { history, state, dispatch } = setup(async ({ params, url, withCredentials }) => {
    assert.equal(url, "/notifications");
    assert.equal(withCredentials, true);
    calls.push(params);
    if (params.status === "read") return slow.promise;
    if (params.page === 2) return page([item(11)], 11, 2);
    return page([item(1), item(1)], 20);
  });
  const old = history({ status: "read" });
  dispatch(changeHistoryQuery({ status: "unread", page: 2 }));
  await Promise.all([dispatch(fetchNotifications()).unwrap(), history({ status: "unread", page: 2 }).unwrap()]);
  slow.resolve(page([item(2, stamp)]));
  await old;
  assert.deepEqual(calls[2], { page: 2, limit: 10, status: "unread" });
  assert.equal(state().notifications.length, 1);
  assert.equal(state().notifications[0]._id, "1");
  assert.equal(state().history.notifications[0]._id, "11");
  assert.equal(state().history.status, "unread");
  assert.equal(state().history.page, 2);
  assert.equal(state().history.notifications[0].recipientId, undefined);
  dispatch(changeHistoryQuery({ status: "read" }));
  assert.equal(state().history.page, 1);
  assert.equal(state().pagination.total, 20);
});

test("one read updates both copies once using server timestamp, blocking duplicate and bulk clicks", async () => {
  const pending = Promise.withResolvers();
  let writes = 0;
  const { history, dispatch, state } = setup(async ({ url }) => {
    if (url === "/notifications") return page([item(1)]);
    if (url.endsWith("/unread-count")) return reply({ unreadCount: 4 });
    writes++;
    return pending.promise;
  });
  await history();
  await dispatch(fetchNotifications());
  await dispatch(fetchUnreadCount());
  const first = dispatch(markNotificationAsRead("1"));
  assert.ok((await dispatch(markNotificationAsRead("1"))).meta.condition);
  assert.ok((await dispatch(markAllNotificationsAsRead())).meta.condition);
  pending.resolve(reply({ notification: item(1, stamp) }));
  await first.unwrap();
  assert.equal(writes, 1);
  assert.equal(state().unreadCount, 3);
  assert.equal(state().notifications[0].readAt, stamp);
  assert.equal(state().history.notifications[0].readAt, stamp);
});

test("last unread on page 2 returns to page 1 and an out-of-range response clamps the page", async () => {
  const { history, dispatch, state } = setup(async ({ method }) =>
    method === "patch" ? reply({ notification: item(11, stamp) }) : page([item(11)], 11, 2),
  );
  dispatch(changeHistoryQuery({ status: "unread", page: 2 }));
  await history({ status: "unread", page: 2 });
  await dispatch(markNotificationAsRead("11"));
  assert.equal(state().history.page, 1);
  assert.equal(state().history.pagination, null);
  api.defaults.adapter = async () => page([], 16, 4);
  await history({ status: "unread", page: 4 });
  assert.equal(state().history.page, 2);
});

test("bulk read invalidates old count and lists without fabricating read timestamps", async () => {
  const late = Promise.withResolvers();
  const { history, dispatch, state } = setup(async ({ method }) =>
    method === "patch" ? reply({ modifiedCount: 3 }) : late.promise,
  );
  const count = dispatch(fetchUnreadCount());
  const list = history();
  const bulk = dispatch(markAllNotificationsAsRead());
  assert.ok((await dispatch(markAllNotificationsAsRead())).meta.condition);
  assert.ok((await dispatch(markNotificationAsRead("1"))).meta.condition);
  await bulk.unwrap();
  late.resolve(reply({ unreadCount: 3, notifications: [item(1)] }));
  await Promise.all([list, count]);
  assert.equal(state().unreadCount, 0);
  assert.equal(state().history.pagination, null);
  assert.equal(state().listVersion, 1);
  assert.equal(state().history.listVersion, 1);
  api.defaults.adapter = async () => page([item(1, stamp)]);
  await history();
  assert.equal(state().history.notifications[0].readAt, stamp);
});

test("loading, abort, failure and empty retry stay isolated", async () => {
  const { history, dispatch, state } = setup(() => new Promise(() => {}));
  const request = history();
  assert.ok(state().history.loading);
  request.abort();
  await request;
  assert.equal(state().history.error, null);
  api.defaults.adapter = async () => { throw new Error("Unavailable"); };
  await history();
  assert.ok(state().history.error);
  assert.equal(state().error, null);
  api.defaults.adapter = async () => page([]);
  await history();
  assert.equal(state().history.error, null);
  assert.equal(state().history.pagination.total, 0);
  await dispatch(fetchNotifications());
  assert.equal(state().pagination.total, 0);
});

test("different reads can finish out of order and failures can be retried", async () => {
  const { history, dispatch, state } = setup(async () => page([item(1), item(2)]));
  await history();
  const slow = Promise.withResolvers();
  api.defaults.adapter = ({ url }) => {
    if (url.endsWith("/1/read")) return slow.promise;
    return Promise.resolve(reply({ notification: item(2, stamp) }));
  };
  const first = dispatch(markNotificationAsRead("1"));
  await dispatch(markNotificationAsRead("2")).unwrap();
  slow.reject(new Error("Unavailable"));
  await first;
  assert.ok(state().mutationError);
  assert.equal(state().history.notifications[0].readAt, null);
  assert.equal(state().history.notifications[1].readAt, stamp);
  assert.deepEqual(state().pendingReads, {});
  api.defaults.adapter = async () => reply({ notification: item(1, stamp) });
  await dispatch(markNotificationAsRead("1")).unwrap();
  assert.equal(state().mutationError, null);
  assert.ok(state().history.notifications.every(row => row.readAt === stamp));
});

test("logout and account change discard cached data and late reads", async () => {
  for (const reset of [clearSession(), setCredentials({ _id: "second" })]) {
    const { dispatch, history, state } = setup(async () => page([item(1)]));
    await history();
    await dispatch(fetchNotifications());
    const late = Promise.withResolvers();
    api.defaults.adapter = () => late.promise;
    const read = dispatch(markNotificationAsRead("1"));
    dispatch(reset);
    late.resolve(reply({ notification: item(1, stamp) }));
    await read;
    assert.deepEqual(state(), notifications(undefined, { type: "init" }));
  }
});
