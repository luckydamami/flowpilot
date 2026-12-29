import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { before, after, beforeEach, test } from "node:test";

import mongoose from "mongoose";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import {
  createNotificationService,
  createBulkNotificationsService,
} from "../services/notificationService.js";
import { NOTIFICATION_TYPES } from "../constants/notificationConstants.js";
import notificationRoutes from "../routes/notificationRoutes.js";
import { errorHandler } from "../middleware/errorMiddleware.js";

// ========================================
// TEST ENVIRONMENT
// ========================================

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomBytes(32).toString("hex");

let mongo;
let server;
let baseUrl;

const objectId = () => new mongoose.Types.ObjectId();

const actorId = objectId();
const recipientId = objectId();
const otherUserId = objectId();
const projectId = objectId();
const taskId = objectId();

// ========================================
// TEST HELPERS
// ========================================

const notificationData = (overrides = {}) => ({
  recipientId,
  actorId,
  projectId,
  taskId,

  type: NOTIFICATION_TYPES.TASK_ASSIGNED,

  title: "New Task Assigned",
  message: "You have been assigned a new task.",

  ...overrides,
});

const createToken = (userId) => {
  return jwt.sign(
    {
      userId: String(userId),
      sessionVersion: 0,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "1h",
      algorithm: "HS256",
    },
  );
};

const request = async (
  path = "",
  { method = "GET", userId = recipientId } = {},
) => {
  const headers = {};

  if (userId) {
    headers.Cookie = `token=${createToken(userId)}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
  });

  const body = await response.json();

  return {
    status: response.status,
    body,
  };
};

// ========================================
// DATABASE AND SERVER SETUP
// ========================================

before(async () => {
  mongo = await MongoMemoryServer.create();

  await mongoose.connect(mongo.getUri(), {
    dbName: "flowpilot_notification_test",
  });

  await User.collection.insertMany(
    [actorId, recipientId, otherUserId].map((id, index) => ({
      _id: id,
      name: `Test User ${index + 1}`,
      email: `user${index + 1}@example.com`,
      isActive: true,
      emailVerificationStatus: "verified",
      passwordSetupRequired: false,
      sessionVersion: 0,
    })),
  );

  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  app.use("/api/notifications", notificationRoutes);

  app.use(errorHandler);

  server = app.listen(0, "127.0.0.1");

  await once(server, "listening");

  baseUrl = `http://127.0.0.1:${server.address().port}/api/notifications`;
});

beforeEach(async () => {
  await Notification.deleteMany({});
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await mongoose.disconnect();

  if (mongo) {
    await mongo.stop();
  }
});

// ========================================
// SERVICE TESTS
// ========================================

test("1. Create single notification", async () => {
  const notification = await createNotificationService(notificationData());

  assert.ok(notification._id);
  assert.equal(notification.title, "New Task Assigned");
  assert.equal(notification.readAt, null);
});

test("2. Prevent self-notification", async () => {
  const result = await createNotificationService(
    notificationData({
      recipientId: actorId,
    }),
  );

  assert.equal(result, null);
  assert.equal(await Notification.countDocuments(), 0);
});

test("3. Reject invalid notification type", async () => {
  await assert.rejects(
    createNotificationService(
      notificationData({
        type: "invalid_type",
      }),
    ),
    { statusCode: 400 },
  );
});

test("4. Reject invalid recipient ID", async () => {
  await assert.rejects(
    createNotificationService(
      notificationData({
        recipientId: "invalid-id",
      }),
    ),
    { statusCode: 400 },
  );
});

test("5. Reject empty title", async () => {
  await assert.rejects(
    createNotificationService(
      notificationData({
        title: "   ",
      }),
    ),
    { statusCode: 400 },
  );
});

test("6. Reject empty message", async () => {
  await assert.rejects(
    createNotificationService(
      notificationData({
        message: "",
      }),
    ),
    { statusCode: 400 },
  );
});

test("7. Reject oversized notification title", async () => {
  await assert.rejects(
    createNotificationService(
      notificationData({
        title: "A".repeat(151),
      }),
    ),
    { statusCode: 400 },
  );
});

test("8. Reject oversized notification message", async () => {
  await assert.rejects(
    createNotificationService(
      notificationData({
        message: "A".repeat(501),
      }),
    ),
    { statusCode: 400 },
  );
});

test("9. Create bulk notifications", async () => {
  const result = await createBulkNotificationsService({
    ...notificationData(),
    recipientIds: [recipientId, otherUserId],
  });

  assert.equal(result.length, 2);
  assert.equal(await Notification.countDocuments(), 2);
});

test("10. Remove duplicate recipients", async () => {
  const result = await createBulkNotificationsService({
    ...notificationData(),

    recipientIds: [recipientId, recipientId, String(recipientId), otherUserId],
  });

  assert.equal(result.length, 2);
});

test("11. Exclude actor from bulk notifications", async () => {
  const result = await createBulkNotificationsService({
    ...notificationData(),
    recipientIds: [actorId, recipientId],
  });

  assert.equal(result.length, 1);

  assert.equal(String(result[0].recipientId), String(recipientId));
});

test("12. Handle empty recipient list", async () => {
  const result = await createBulkNotificationsService({
    ...notificationData(),
    recipientIds: [],
  });

  assert.deepEqual(result, []);
});

// ========================================
// API TESTS
// ========================================

test("13. Fetch empty notification history", async () => {
  const { status, body } = await request();

  assert.equal(status, 200);
  assert.deepEqual(body.data.notifications, []);
  assert.equal(body.data.pagination.total, 0);
});

test("14. Fetch only current user notifications", async () => {
  await createNotificationService(notificationData());

  await createNotificationService(
    notificationData({
      recipientId: otherUserId,
    }),
  );

  const { status, body } = await request();

  assert.equal(status, 200);
  assert.equal(body.data.notifications.length, 1);

  assert.equal(body.data.notifications[0].recipientId, String(recipientId));
});

test("15. Notification pagination", async () => {
  await Notification.insertMany(
    Array.from({ length: 5 }, () => notificationData()),
  );

  const { status, body } = await request("?page=1&limit=2");

  assert.equal(status, 200);
  assert.equal(body.data.notifications.length, 2);
  assert.equal(body.data.pagination.total, 5);
  assert.equal(body.data.pagination.totalPages, 3);
  assert.equal(body.data.pagination.hasNextPage, true);
});

test("16. Fetch unread notifications only", async () => {
  await Notification.create(notificationData());

  await Notification.create(
    notificationData({
      readAt: new Date(),
    }),
  );

  const { status, body } = await request("?status=unread");

  assert.equal(status, 200);
  assert.equal(body.data.notifications.length, 1);
  assert.equal(body.data.notifications[0].readAt, null);
});

test("17. Fetch read notifications only", async () => {
  await Notification.create(notificationData());

  await Notification.create(
    notificationData({
      readAt: new Date(),
    }),
  );

  const { status, body } = await request("?status=read");

  assert.equal(status, 200);
  assert.equal(body.data.notifications.length, 1);
  assert.ok(body.data.notifications[0].readAt);
});

test("18. Get accurate unread count", async () => {
  await Notification.insertMany([
    notificationData(),
    notificationData(),
    notificationData({ readAt: new Date() }),
    notificationData({ recipientId: otherUserId }),
  ]);

  const { status, body } = await request("/unread-count");

  assert.equal(status, 200);
  assert.equal(body.data.unreadCount, 2);
});

test("19. Mark single notification as read", async () => {
  const notification = await Notification.create(notificationData());

  const { status, body } = await request(`/${notification._id}/read`, {
    method: "PATCH",
  });

  assert.equal(status, 200);
  assert.ok(body.data.notification.readAt);

  const saved = await Notification.findById(notification._id);

  assert.ok(saved.readAt);
});

test("20. Preserve original read timestamp", async () => {
  const originalDate = new Date("2026-01-01T00:00:00.000Z");

  const notification = await Notification.create(
    notificationData({
      readAt: originalDate,
    }),
  );

  const { status, body } = await request(`/${notification._id}/read`, {
    method: "PATCH",
  });

  assert.equal(status, 200);

  assert.equal(body.data.notification.readAt, originalDate.toISOString());
});

test("21. Mark all notifications as read", async () => {
  await Notification.insertMany([
    notificationData(),
    notificationData(),
    notificationData(),
  ]);

  const { status, body } = await request("/read-all", {
    method: "PATCH",
  });

  assert.equal(status, 200);
  assert.equal(body.data.modifiedCount, 3);

  const unread = await Notification.countDocuments({
    recipientId,
    readAt: null,
  });

  assert.equal(unread, 0);
});

test("22. Repeated mark all returns zero", async () => {
  await Notification.create(notificationData());

  await request("/read-all", {
    method: "PATCH",
  });

  const { status, body } = await request("/read-all", {
    method: "PATCH",
  });

  assert.equal(status, 200);
  assert.equal(body.data.modifiedCount, 0);
});

// ========================================
// AUTHORIZATION AND VALIDATION TESTS
// ========================================

test("23. Reject unauthenticated requests", async () => {
  const { status } = await request("", {
    userId: null,
  });

  assert.equal(status, 401);
});

test("24. Prevent reading another user's notification", async () => {
  const notification = await Notification.create(
    notificationData({
      recipientId: otherUserId,
    }),
  );

  const { status } = await request(`/${notification._id}/read`, {
    method: "PATCH",
  });

  assert.equal(status, 404);

  const saved = await Notification.findById(notification._id);

  assert.equal(saved.readAt, null);
});

test("25. Mark all does not affect another user", async () => {
  await Notification.create(notificationData());

  const otherNotification = await Notification.create(
    notificationData({
      recipientId: otherUserId,
    }),
  );

  await request("/read-all", {
    method: "PATCH",
  });

  const saved = await Notification.findById(otherNotification._id);

  assert.equal(saved.readAt, null);
});

test("26. Reject invalid notification ID", async () => {
  const { status } = await request("/invalid-id/read", {
    method: "PATCH",
  });

  assert.equal(status, 400);
});

test("27. Reject non-existing notification", async () => {
  const { status } = await request(`/${objectId()}/read`, {
    method: "PATCH",
  });

  assert.equal(status, 404);
});

test("28. Reject invalid pagination", async () => {
  const { status } = await request("?page=0&limit=100");

  assert.equal(status, 400);
});

test("29. Reject invalid notification filter", async () => {
  const { status } = await request("?status=invalid");

  assert.equal(status, 400);
});

test("30. Reject recipient ID query manipulation", async () => {
  const { status } = await request(`?recipientId=${otherUserId}`);

  assert.equal(status, 400);
});
