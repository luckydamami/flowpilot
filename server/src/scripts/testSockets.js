import assert from "node:assert/strict";
import { before, after, afterEach, test } from "node:test";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import Notification from "../models/Notification.js";
import {
  revokeSessionToken,
  verifyUserSession,
} from "../services/sessionService.js";

import {
  createNotificationService,
  createBulkNotificationsService,
  markNotificationAsReadService,
  markAllNotificationsAsReadService,
} from "../services/notificationService.js";

import { NOTIFICATION_TYPES } from "../constants/notificationConstants.js";

import { SOCKET_EVENTS } from "../constants/socketEvents.js";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import { io as Client } from "socket.io-client";

import {
  disconnectSocketSession,
  disconnectInvalidatedSessions,
} from "../services/socketService.js";
import User from "../models/User.js";
import { initializeSocket } from "../config/socket.js";
import { getUserRoom } from "../utils/socketRooms.js";

// ========================================
// 1. TEST ENVIRONMENT
// ========================================

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomBytes(32).toString("hex");

const CLIENT_URL = "http://localhost:5173";

let mongo;
let httpServer;
let io;
let serverUrl;

const clients = new Set();

const userId = new mongoose.Types.ObjectId();
const otherUserId = new mongoose.Types.ObjectId();
const inactiveUserId = new mongoose.Types.ObjectId();

// ========================================
// 2. JWT HELPER
// ========================================

const createToken = (id, sessionVersion = 0, expiresIn = "1h") => {
  return jwt.sign(
    {
      userId: String(id),
      sessionVersion,
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn,
      jwtid: randomBytes(16).toString("hex"),
    },
  );
};

// ========================================
// 3. SOCKET CLIENT HELPER
// ========================================

const createClient = (token, origin = CLIENT_URL) => {
  const headers = {
    Origin: origin,
  };

  if (token) {
    headers.Cookie = `token=${token}`;
  }

  const client = Client(serverUrl, {
    autoConnect: false,
    forceNew: true,
    reconnection: false,
    timeout: 3000,
    transports: ["websocket"],
    extraHeaders: headers,
  });

  clients.add(client);

  return client;
};

// ========================================
// 4. CONNECTION HELPER
// ========================================

const connectClient = (client) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Socket connection timeout"));
    }, 5000);

    client.once("connect", () => {
      clearTimeout(timer);
      resolve(client);
    });

    client.once("connect_error", (error) => {
      clearTimeout(timer);
      reject(error);
    });

    client.connect();
  });
};

// Wait for authenticated room membership
const waitForRoom = async (client, id) => {
  const room = getUserRoom(id);

  for (let attempt = 0; attempt < 100; attempt++) {
    const socket = io.sockets.sockets.get(client.id);

    if (socket?.rooms.has(room)) {
      return socket;
    }

    await delay(30);
  }

  throw new Error("Private room join timeout");
};

// ========================================
// 5. DATABASE AND SERVER SETUP
// ========================================

before(async () => {
  mongo = await MongoMemoryServer.create();

  await mongoose.connect(mongo.getUri(), {
    dbName: "flowpilot_socket_test",
  });

  await User.collection.insertMany(
    [userId, otherUserId, inactiveUserId].map((id, index) => ({
      _id: id,
      name: `Socket User ${index + 1}`,
      email: `socket${index + 1}@example.com`,
      isActive: index !== 2,
      emailVerificationStatus: "verified",
      passwordSetupRequired: false,
      sessionVersion: 0,
    })),
  );

  httpServer = createServer();

  io = initializeSocket(httpServer, CLIENT_URL);

  httpServer.listen(0, "127.0.0.1");

  await once(httpServer, "listening");

  serverUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

// ========================================
// 6. CLEANUP
// ========================================

afterEach(() => {
  for (const client of clients) {
    client.disconnect();
  }

  clients.clear();
});

after(async () => {
  if (io) {
    await new Promise((resolve) => io.close(resolve));
  }

  await mongoose.disconnect();

  if (mongo) {
    await mongo.stop();
  }
});

// ========================================
// 7. AUTHENTICATION TESTS
// ========================================

test("1. Valid JWT connects successfully", async () => {
  const client = createClient(createToken(userId));

  await connectClient(client);

  const socket = await waitForRoom(client, userId);

  assert.equal(client.connected, true);
  assert.equal(socket.data.userId, String(userId));
  assert.equal(socket.data.sessionVersion, 0);
});

test("2. Reject missing JWT", async () => {
  const client = createClient();

  await assert.rejects(connectClient(client), /Authentication failed/);

  assert.equal(client.connected, false);
});

test("3. Reject invalid JWT", async () => {
  const client = createClient("invalid-token");

  await assert.rejects(connectClient(client), /Authentication failed/);
});

test("4. Reject expired JWT", async () => {
  const client = createClient(createToken(userId, 0, "-1s"));

  await assert.rejects(connectClient(client), /Authentication failed/);
});

test("5. Reject invalid session version", async () => {
  const client = createClient(createToken(userId, 99));

  await assert.rejects(connectClient(client), /Authentication failed/);
});

test("6. Reject inactive user", async () => {
  const client = createClient(createToken(inactiveUserId));

  await assert.rejects(connectClient(client), /Authentication failed/);
});

test("7. Reject non-existing user", async () => {
  const unknownId = new mongoose.Types.ObjectId();

  const client = createClient(createToken(unknownId));

  await assert.rejects(connectClient(client), /Authentication failed/);
});
// ========================================
// 8. PRIVATE ROOM ISOLATION TESTS
// ========================================

test("8. User joins own private room", async () => {
  const client = createClient(createToken(userId));

  await connectClient(client);

  const socket = await waitForRoom(client, userId);

  assert.ok(socket.rooms.has(getUserRoom(userId)));

  assert.equal(socket.rooms.has(getUserRoom(otherUserId)), false);
});

test("9. Different users join separate rooms", async () => {
  const clientA = createClient(createToken(userId));
  const clientB = createClient(createToken(otherUserId));

  await Promise.all([connectClient(clientA), connectClient(clientB)]);

  const socketA = await waitForRoom(clientA, userId);
  const socketB = await waitForRoom(clientB, otherUserId);

  const roomA = getUserRoom(userId);
  const roomB = getUserRoom(otherUserId);

  assert.notEqual(roomA, roomB);

  assert.ok(socketA.rooms.has(roomA));
  assert.ok(socketB.rooms.has(roomB));

  assert.equal(socketA.rooms.has(roomB), false);
  assert.equal(socketB.rooms.has(roomA), false);

  assert.notEqual(socketA.data.sessionRoom, socketB.data.sessionRoom);
});

test("10. Private event reaches only intended user", async () => {
  const clientA = createClient(createToken(userId));
  const clientB = createClient(createToken(otherUserId));

  await Promise.all([connectClient(clientA), connectClient(clientB)]);

  await waitForRoom(clientA, userId);
  await waitForRoom(clientB, otherUserId);

  const receivedByA = [];
  const receivedByB = [];

  clientA.on("test:private", (data) => {
    receivedByA.push(data);
  });

  clientB.on("test:private", (data) => {
    receivedByB.push(data);
  });

  const completed = Promise.all([
    once(clientA, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
    once(clientB, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
  ]);

  io.to(getUserRoom(userId)).emit("test:private", {
    message: "Private notification",
  });

  io.emit("test:complete");

  await completed;

  assert.equal(receivedByA.length, 1);
  assert.equal(receivedByB.length, 0);

  assert.equal(receivedByA[0].message, "Private notification");
});
// ========================================
// 9. REAL-TIME NOTIFICATION DELIVERY TESTS
// ========================================

test("11. Single notification delivered in real time", async () => {
  const client = createClient(createToken(userId));

  await connectClient(client);
  await waitForRoom(client, userId);

  const received = [];

  client.on(SOCKET_EVENTS.NOTIFICATION_CREATED, (data) => {
    received.push(data);
  });

  const notification = await createNotificationService({
    recipientId: userId,
    actorId: otherUserId,
    projectId: new mongoose.Types.ObjectId(),
    taskId: new mongoose.Types.ObjectId(),
    type: NOTIFICATION_TYPES.TASK_ASSIGNED,
    title: "New Task Assigned",
    message: "You have been assigned a new task.",
  });

  const completed = once(client, "test:complete", {
    signal: AbortSignal.timeout(3000),
  });

  io.to(client.id).emit("test:complete");

  await completed;

  // Verify database persistence
  const savedNotification = await Notification.findById(notification._id);

  assert.ok(savedNotification);

  // Verify real-time delivery
  assert.equal(received.length, 1);

  assert.equal(received[0].notificationId, String(notification._id));
});

test("12. Bulk notifications delivered to correct users", async () => {
  const clientA = createClient(createToken(userId));
  const clientB = createClient(createToken(otherUserId));

  await Promise.all([connectClient(clientA), connectClient(clientB)]);

  await waitForRoom(clientA, userId);
  await waitForRoom(clientB, otherUserId);

  const receivedA = [];
  const receivedB = [];

  clientA.on(SOCKET_EVENTS.NOTIFICATION_CREATED, (data) => {
    receivedA.push(data);
  });

  clientB.on(SOCKET_EVENTS.NOTIFICATION_CREATED, (data) => {
    receivedB.push(data);
  });

  const notifications = await createBulkNotificationsService({
    recipientIds: [userId, otherUserId],
    actorId: new mongoose.Types.ObjectId(),
    projectId: new mongoose.Types.ObjectId(),
    taskId: new mongoose.Types.ObjectId(),
    commentId: new mongoose.Types.ObjectId(),
    type: NOTIFICATION_TYPES.COMMENT_ADDED,
    title: "New Comment",
    message: "A new comment was added to your task.",
  });

  const completed = Promise.all([
    once(clientA, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
    once(clientB, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
  ]);

  io.emit("test:complete");

  await completed;

  assert.equal(notifications.length, 2);

  assert.equal(receivedA.length, 1);
  assert.equal(receivedB.length, 1);

  const notificationA = notifications.find(
    (item) => String(item.recipientId) === String(userId),
  );

  const notificationB = notifications.find(
    (item) => String(item.recipientId) === String(otherUserId),
  );

  assert.equal(receivedA[0].notificationId, String(notificationA._id));

  assert.equal(receivedB[0].notificationId, String(notificationB._id));
});

// ========================================
// 10. NOTIFICATION READ EVENT TESTS
// ========================================

test("13. Single notification read event delivered", async () => {
  const client = createClient(createToken(userId));

  await connectClient(client);
  await waitForRoom(client, userId);

  const notification = await createNotificationService({
    recipientId: userId,
    actorId: otherUserId,
    projectId: new mongoose.Types.ObjectId(),
    taskId: new mongoose.Types.ObjectId(),
    type: NOTIFICATION_TYPES.TASK_ASSIGNED,
    title: "New Task Assigned",
    message: "Testing notification read event.",
  });

  const received = [];

  client.on(SOCKET_EVENTS.NOTIFICATION_READ, (data) => {
    received.push(data);
  });

  const updated = await markNotificationAsReadService(notification._id, userId);

  // Repeat request to verify duplicate prevention
  await markNotificationAsReadService(notification._id, userId);

  const completed = once(client, "test:complete", {
    signal: AbortSignal.timeout(3000),
  });

  io.to(client.id).emit("test:complete");

  await completed;

  assert.ok(updated.readAt);
  assert.equal(received.length, 1);

  assert.equal(received[0].notificationId, String(notification._id));

  assert.equal(received[0].readAt, updated.readAt.toISOString());
});

test("14. Mark all notifications read event delivered", async () => {
  const client = createClient(createToken(userId));

  await connectClient(client);
  await waitForRoom(client, userId);

  // Create two unread notifications
  for (let i = 0; i < 2; i++) {
    await createNotificationService({
      recipientId: userId,
      actorId: otherUserId,
      projectId: new mongoose.Types.ObjectId(),
      taskId: new mongoose.Types.ObjectId(),
      type: NOTIFICATION_TYPES.TASK_ASSIGNED,
      title: `Test Task ${i + 1}`,
      message: "Testing mark all notification event.",
    });
  }

  const unreadBefore = await Notification.countDocuments({
    recipientId: userId,
    readAt: null,
  });

  const received = [];

  client.on(SOCKET_EVENTS.NOTIFICATIONS_READ_ALL, (data) => {
    received.push(data);
  });

  const result = await markAllNotificationsAsReadService(userId);

  // Repeat request to verify duplicate prevention
  const repeatedResult = await markAllNotificationsAsReadService(userId);

  const completed = once(client, "test:complete", {
    signal: AbortSignal.timeout(3000),
  });

  io.to(client.id).emit("test:complete");

  await completed;

  const unreadAfter = await Notification.countDocuments({
    recipientId: userId,
    readAt: null,
  });

  assert.ok(unreadBefore >= 2);
  assert.equal(result.modifiedCount, unreadBefore);
  assert.equal(repeatedResult.modifiedCount, 0);
  assert.equal(unreadAfter, 0);

  assert.equal(received.length, 1);
  assert.equal(received[0].modifiedCount, unreadBefore);
});
// ========================================
// 11. MULTIPLE DEVICE AND TAB TESTS
// ========================================

test("15. Same user receives notification on multiple tabs", async () => {
  // Same login session
  const token = createToken(userId);

  const tabA = createClient(token);
  const tabB = createClient(token);

  await Promise.all([connectClient(tabA), connectClient(tabB)]);

  const socketA = await waitForRoom(tabA, userId);
  const socketB = await waitForRoom(tabB, userId);

  assert.notEqual(tabA.id, tabB.id);

  assert.equal(socketA.data.sessionRoom, socketB.data.sessionRoom);

  const receivedA = [];
  const receivedB = [];

  tabA.on(SOCKET_EVENTS.NOTIFICATION_CREATED, (data) => {
    receivedA.push(data);
  });

  tabB.on(SOCKET_EVENTS.NOTIFICATION_CREATED, (data) => {
    receivedB.push(data);
  });

  const notification = await createNotificationService({
    recipientId: userId,
    actorId: otherUserId,
    projectId: new mongoose.Types.ObjectId(),
    taskId: new mongoose.Types.ObjectId(),
    type: NOTIFICATION_TYPES.TASK_ASSIGNED,
    title: "Multiple Tab Test",
    message: "Testing multiple browser tabs.",
  });

  const completed = Promise.all([
    once(tabA, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
    once(tabB, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
  ]);

  io.emit("test:complete");

  await completed;

  assert.equal(receivedA.length, 1);
  assert.equal(receivedB.length, 1);

  assert.equal(receivedA[0].notificationId, String(notification._id));

  assert.equal(receivedB[0].notificationId, String(notification._id));
});

test("16. Different devices synchronize notification read", async () => {
  // Separate login sessions for the same user
  const laptop = createClient(createToken(userId));
  const mobile = createClient(createToken(userId));

  await Promise.all([connectClient(laptop), connectClient(mobile)]);

  const laptopSocket = await waitForRoom(laptop, userId);
  const mobileSocket = await waitForRoom(mobile, userId);

  // Both devices must have separate sessions
  assert.notEqual(laptopSocket.data.sessionRoom, mobileSocket.data.sessionRoom);

  const notification = await createNotificationService({
    recipientId: userId,
    actorId: otherUserId,
    projectId: new mongoose.Types.ObjectId(),
    taskId: new mongoose.Types.ObjectId(),
    type: NOTIFICATION_TYPES.TASK_ASSIGNED,
    title: "Multiple Device Test",
    message: "Testing cross-device read synchronization.",
  });

  const laptopEvents = [];
  const mobileEvents = [];

  laptop.on(SOCKET_EVENTS.NOTIFICATION_READ, (data) => {
    laptopEvents.push(data);
  });

  mobile.on(SOCKET_EVENTS.NOTIFICATION_READ, (data) => {
    mobileEvents.push(data);
  });

  await markNotificationAsReadService(notification._id, userId);

  const completed = Promise.all([
    once(laptop, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
    once(mobile, "test:complete", {
      signal: AbortSignal.timeout(3000),
    }),
  ]);

  io.emit("test:complete");

  await completed;

  assert.equal(laptopEvents.length, 1);
  assert.equal(mobileEvents.length, 1);

  assert.equal(laptopEvents[0].notificationId, String(notification._id));

  assert.deepEqual(laptopEvents[0], mobileEvents[0]);
});
// ========================================
// 12. LOGOUT AND JWT EXPIRY TESTS
// ========================================

test("17. Logout disconnects current socket session", async () => {
  const token = createToken(userId);

  const client = createClient(token);

  await connectClient(client);
  await waitForRoom(client, userId);

  assert.equal(client.connected, true);

  const disconnected = once(client, "disconnect", {
    signal: AbortSignal.timeout(3000),
  });

  // Simulate logout
  disconnectSocketSession(token);

  const [reason] = await disconnected;

  assert.equal(client.connected, false);
  assert.equal(reason, "io server disconnect");
});

test("18. Logout disconnects same-session tabs only", async () => {
  const laptopToken = createToken(userId);
  const mobileToken = createToken(userId);

  const tabA = createClient(laptopToken);
  const tabB = createClient(laptopToken);
  const mobile = createClient(mobileToken);

  await Promise.all([
    connectClient(tabA),
    connectClient(tabB),
    connectClient(mobile),
  ]);

  await Promise.all([
    waitForRoom(tabA, userId),
    waitForRoom(tabB, userId),
    waitForRoom(mobile, userId),
  ]);

  const disconnected = Promise.all([
    once(tabA, "disconnect", {
      signal: AbortSignal.timeout(3000),
    }),
    once(tabB, "disconnect", {
      signal: AbortSignal.timeout(3000),
    }),
  ]);

  // Logout from laptop session
  disconnectSocketSession(laptopToken);

  await disconnected;

  assert.equal(tabA.connected, false);
  assert.equal(tabB.connected, false);

  // Mobile session must remain active
  assert.equal(mobile.connected, true);

  const received = once(mobile, "test:active", {
    signal: AbortSignal.timeout(3000),
  });

  io.to(mobile.id).emit("test:active", {
    active: true,
  });

  const [data] = await received;

  assert.equal(data.active, true);
});

test("19. JWT expiry automatically disconnects socket", async () => {
  // Create short-lived test JWT
  const token = createToken(userId, 0, "5s");

  const client = createClient(token);

  await connectClient(client);
  await waitForRoom(client, userId);

  assert.equal(client.connected, true);

  const disconnected = once(client, "disconnect", {
    signal: AbortSignal.timeout(9000),
  });

  const [reason] = await disconnected;

  assert.equal(client.connected, false);
  assert.equal(reason, "io server disconnect");

  // Ensure token has actually expired
  assert.throws(() => jwt.verify(token, process.env.JWT_SECRET), {
    name: "TokenExpiredError",
  });
});

// ========================================
// 13. SESSION INVALIDATION TESTS
// ========================================

test("20. Password change disconnects previous sessions", async () => {
  const testUserId = new mongoose.Types.ObjectId();

  await User.collection.insertOne({
    _id: testUserId,
    name: "Password Change User",
    email: "passwordchange@example.com",
    isActive: true,
    emailVerificationStatus: "verified",
    passwordSetupRequired: false,
    sessionVersion: 0,
  });

  const laptop = createClient(createToken(testUserId, 0));
  const mobile = createClient(createToken(testUserId, 0));

  await Promise.all([connectClient(laptop), connectClient(mobile)]);

  await Promise.all([
    waitForRoom(laptop, testUserId),
    waitForRoom(mobile, testUserId),
  ]);

  const disconnected = Promise.all([
    once(laptop, "disconnect", {
      signal: AbortSignal.timeout(3000),
    }),
    once(mobile, "disconnect", {
      signal: AbortSignal.timeout(3000),
    }),
  ]);

  // Simulate session invalidation after password change
  await User.updateOne({ _id: testUserId }, { $inc: { sessionVersion: 1 } });

  await disconnectInvalidatedSessions(testUserId, 1);

  await disconnected;

  assert.equal(laptop.connected, false);
  assert.equal(mobile.connected, false);
});

test("21. Reject old session and preserve fresh login", async () => {
  const testUserId = new mongoose.Types.ObjectId();

  await User.collection.insertOne({
    _id: testUserId,
    name: "Password Reset User",
    email: "passwordreset@example.com",
    isActive: true,
    emailVerificationStatus: "verified",
    passwordSetupRequired: false,
    sessionVersion: 1,
  });

  // Previous session token
  const oldClient = createClient(createToken(testUserId, 0));

  await assert.rejects(connectClient(oldClient), /Authentication failed/);

  assert.equal(oldClient.connected, false);

  // Fresh login session
  const newClient = createClient(createToken(testUserId, 1));

  await connectClient(newClient);

  const socket = await waitForRoom(newClient, testUserId);

  assert.equal(newClient.connected, true);
  assert.equal(socket.data.sessionVersion, 1);

  // Repeated invalidation must preserve fresh sessions
  await disconnectInvalidatedSessions(testUserId, 1);

  const received = once(newClient, "test:active", {
    signal: AbortSignal.timeout(3000),
  });

  io.to(newClient.id).emit("test:active", {
    active: true,
  });

  const [data] = await received;

  assert.equal(data.active, true);
  assert.equal(newClient.connected, true);
});

// ========================================
// 14. TOKEN REVOCATION SECURITY TESTS
// ========================================

test("22. Revoked JWT fails session verification", async () => {
  const token = createToken(userId);

  await revokeSessionToken(token);

  await assert.rejects(
    verifyUserSession(token),
    (error) => error.statusCode === 401,
  );
});

test("23. Revoked JWT cannot reconnect socket", async () => {
  const token = createToken(userId);

  await revokeSessionToken(token);

  const client = createClient(token);

  await assert.rejects(connectClient(client), /Authentication failed/);

  assert.equal(client.connected, false);
});

test("24. Logout preserves independent login sessions", async () => {
  const firstToken = createToken(userId);
  const secondToken = createToken(userId);

  await revokeSessionToken(firstToken);

  await assert.rejects(
    verifyUserSession(firstToken),
    (error) => error.statusCode === 401,
  );

  const session = await verifyUserSession(secondToken);

  assert.equal(String(session.user._id), String(userId));

  const client = createClient(secondToken);

  await connectClient(client);
  await waitForRoom(client, userId);

  assert.equal(client.connected, true);
});
