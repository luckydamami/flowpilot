import assert from "node:assert/strict";
import { once } from "node:events";
import { setImmediate as nextTurn } from "node:timers/promises";
import { randomBytes } from "node:crypto";
import RevokedToken from "../models/RevokedToken.js";
import { after, before, beforeEach, mock, test } from "node:test";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

import User from "../models/User.js";

import {
  requireVerifiedEmail,
  sendVerificationEmail,
} from "../services/emailVerificationService.js";

import { hashEmailVerificationToken } from "../utils/emailVerificationToken.js";

import {
  loginLimiter,
  resendVerificationLimiter,
  resendVerificationEmailLimiter,
  verifyEmailLimiter,
} from "../middleware/rateLimitMiddleware.js";

// ========================================
// TEST ENVIRONMENT CONFIGURATION
// ========================================

Object.assign(process.env, {
  NODE_ENV: "test",
  CLIENT_URL: "https://client.example",
  JWT_SECRET: randomBytes(32).toString("hex"),
  JWT_EXPIRES_IN: "1h",
  EMAIL_TRANSPORT: "stream",
  EMAIL_FROM_NAME: "FlowPilot",
  EMAIL_FROM_ADDRESS: "test@example.com",
});

const credentials = {
  email: "person@example.com",
  password: "Test-password-17",
};

const registration = {
  ...credentials,
  name: "Test Person",
};

const password = await bcrypt.hash(credentials.password, 4);

let server;
let base;
let record;
let mail;
let delivery;

// ========================================
// MOCK DATABASE FILTER MATCHING
// ========================================

function matches(filter) {
  if (!record) return false;

  return Object.entries(filter).every(([key, value]) => {
    // MongoDB $or operator
    if (key === "$or") {
      return value.some(matches);
    }

    // MongoDB ObjectId comparison
    if (key === "_id") {
      return record._id.equals(value);
    }

    const actual = record[key];

    // MongoDB null or missing field comparison
    if (value === null) {
      return actual === null || actual === undefined;
    }

    // Less than or equal
    if (value?.$lte !== undefined) {
      return actual instanceof Date && actual <= value.$lte;
    }

    // Greater than
    if (value?.$gt !== undefined) {
      return actual instanceof Date && actual > value.$gt;
    }

    return actual === value;
  });
}

// ========================================
// SIMULATE COOLDOWN EXPIRATION
// ========================================

function endCooldown() {
  assert.ok(record.emailVerificationSentAt instanceof Date);

  record.emailVerificationSentAt = new Date(Date.now() - 61_000);
}

// ========================================
// MOCK DATABASE UPDATE
// ========================================

function applyUpdate(update) {
  Object.assign(record, update.$set);

  for (const key of Object.keys(update.$unset ?? {})) {
    delete record[key];
  }

  for (const [key, amount] of Object.entries(update.$inc ?? {})) {
    record[key] = (record[key] ?? 0) + amount;
  }
}

// ========================================
// TEST SETUP
// ========================================

before(async () => {
  // Mock revoked token lookup for email verification tests
  mock.method(RevokedToken, "exists", async () => null);
  // Mock email transport
  mock.method(nodemailer, "createTransport", () => ({
    async sendMail(message) {
      mail = message;

      await delivery?.();

      return {
        messageId: "test-only",
      };
    },
  }));

  // Mock insert operation
  mock.method(User.collection, "insertOne", async (doc) => {
    record = { ...doc };

    return {
      acknowledged: true,
      insertedId: doc._id,
    };
  });

  // Mock find operation
  mock.method(User.collection, "findOne", async (filter) =>
    matches(filter) ? { ...record } : null,
  );

  // Mock findOneAndUpdate operation
  mock.method(
    User.collection,
    "findOneAndUpdate",
    async (filter, update, options) => {
      if (!matches(filter)) return null;

      const before = { ...record };

      applyUpdate(update);

      return options?.returnDocument === "after" ? { ...record } : before;
    },
  );

  // Mock updateOne operation
  mock.method(User.collection, "updateOne", async (filter, update) => {
    if (!matches(filter)) {
      return {
        matchedCount: 0,
        modifiedCount: 0,
      };
    }

    applyUpdate(update);

    return {
      matchedCount: 1,
      modifiedCount: 1,
    };
  });

  // Start isolated test server
  const { default: app } = await import("../app.js");

  server = app.listen(0, "127.0.0.1");

  await once(server, "listening");

  base = "http://127.0.0.1:" + server.address().port + "/api/auth/";
});

// ========================================
// TEST CLEANUP
// ========================================

after(() => {
  server?.close();

  mock.restoreAll();
});

beforeEach(async () => {
  await verifyEmailLimiter.resetKey("127.0.0.1");

  await loginLimiter.resetKey("127.0.0.1");
  await resendVerificationLimiter.resetKey("127.0.0.1");
  await resendVerificationEmailLimiter.resetKey(
    "resend-verification:" + credentials.email,
  );

  record = null;
  mail = null;
  delivery = null;
});

// ========================================
// HTTP REQUEST HELPER
// ========================================

async function request(path, body, cookie) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",

    headers: {
      "content-type": "application/json",
      ...(cookie && { cookie }),
    },

    body: JSON.stringify(body),
  });

  return {
    status: response.status,
    cookie: response.headers.get("set-cookie"),
    body: await response.json(),
  };
}

// ========================================
// TEST 1 - USER REGISTRATION
// ========================================

test("registration creates a pending account and issues only a browser proof", async () => {
  const start = Date.now();

  const result = await request("register", {
    ...registration,
    emailVerificationStatus: "verified",
  });

  assert.equal(result.status, 201);

  assert.ok(result.cookie?.startsWith("flowpilot-registration="));

  assert.ok(result.cookie.includes("HttpOnly"));

  assert.equal(result.body.data.verificationEmailSent, true);

  assert.equal(record.emailVerificationStatus, "pending");

  assert.equal(result.body.data.user.emailVerificationStatus, "pending");

  assert.ok(await bcrypt.compare(credentials.password, record.password));

  assert.equal(mail.to, credentials.email);

  const token = mail.text.match(/verify-email#token=([a-f0-9]{64})/)[1];

  assert.ok(mail.html.includes(token));

  assert.equal(
    record.emailVerificationTokenHash,
    hashEmailVerificationToken(token),
  );

  assert.ok(record.emailVerificationSentAt instanceof Date);

  const issued = record.emailVerificationExpiresAt.getTime() - 86400000;

  assert.ok(issued >= start && issued <= Date.now());

  assert.ok(!JSON.stringify(record).includes(token));

  assert.doesNotMatch(
    JSON.stringify(result.body),
    /password|token|expiresAt|[a-f0-9]{64}/i,
  );

  const previous = record.emailVerificationTokenHash;

  // Duplicate registration
  assert.equal((await request("register", registration)).status, 409);

  assert.equal(record.emailVerificationTokenHash, previous);

  // Immediate resend must be blocked
  assert.equal(await sendVerificationEmail(record._id), false);

  assert.equal(record.emailVerificationTokenHash, previous);

  // Simulate cooldown completion
  endCooldown();

  assert.ok(await sendVerificationEmail(record._id));

  assert.notEqual(record.emailVerificationTokenHash, previous);
});

// ========================================
// TEST 2 - EMAIL DELIVERY FAILURE
// ========================================

test("delivery failure keeps the pending account without a usable token", async () => {
  delivery = () => {
    throw new Error("Simulated delivery failure");
  };

  const result = await request("register", registration);

  assert.equal(result.status, 201);

  assert.equal(result.cookie, null);

  assert.equal(result.body.data.verificationEmailSent, false);

  assert.equal(record.emailVerificationStatus, "pending");

  assert.equal(record.emailVerificationTokenHash, undefined);

  assert.equal(record.emailVerificationExpiresAt, undefined);

  assert.ok(mail, "The failing delivery must actually be attempted");

  assert.ok(record.emailVerificationSentAt instanceof Date);

  assert.equal(await sendVerificationEmail(record._id), false);

  assert.equal(record.emailVerificationTokenHash, undefined);

  assert.doesNotMatch(
    JSON.stringify(result.body),
    /simulated|token|[a-f0-9]{64}/i,
  );
});

// ========================================
// USER FIXTURE HELPER
// ========================================

function fixture(status, isActive = true) {
  const user = new User({
    ...registration,
    password,
    isActive,
  }).toObject();

  if (status === undefined) {
    delete user.emailVerificationStatus;
  } else {
    user.emailVerificationStatus = status;
  }

  return user;
}

// ========================================
// TEST 3 - LATE DELIVERY FAILURE
// ========================================

test("a late failure cannot remove a newer verification link", async () => {
  record = fixture("pending");

  let first;
  let newer;
  let secondDelivery;

  delivery = async () => {
    delivery = null;

    first = record.emailVerificationTokenHash;

    endCooldown();

    secondDelivery = await sendVerificationEmail(record._id);

    newer = record.emailVerificationTokenHash;

    throw new Error("First delivery failed");
  };

  assert.equal(await sendVerificationEmail(record._id), false);

  assert.ok(secondDelivery);

  assert.ok(newer);

  assert.notEqual(first, newer);

  assert.equal(record.emailVerificationTokenHash, newer);

  assert.ok(record.emailVerificationSentAt instanceof Date);
});

// ========================================
// TEST 4 - ACCOUNT ELIGIBILITY
// ========================================

test("verification messages are limited to active pending accounts", async () => {
  for (const status of ["verified", "legacy", "pending"]) {
    record = fixture(status, status !== "pending");

    assert.equal(await sendVerificationEmail(record._id), false);

    assert.equal(mail, null);
  }
});

async function resend() {
  mail = null;
  const result = await request("resend-verification", {
    email: credentials.email,
  });
  assert.equal(result.status, 202);
  // The controller queues the work with setImmediate. All I/O is mocked.
  await nextTurn();
  return result.body;
}

test("resend sends setup instructions without replacing a verified user's reset link", async () => {
  record = fixture("verified");
  record.passwordSetupRequired = true;
  record.passwordResetTokenHash = "existing";
  const accepted = await resend();
  assert.equal(mail.to, credentials.email);
  assert.match(mail.text, /\/forgot-password/);
  assert.doesNotMatch(mail.text, /#token=/);
  assert.equal(record.emailVerificationStatus, "verified");
  assert.equal(record.emailVerificationTokenHash, undefined);
  assert.equal(record.passwordResetTokenHash, "existing");
  assert.equal(record.passwordSetupRequired, true);
  assert.deepEqual(await resend(), accepted);
  assert.equal(mail, null);
  endCooldown();
  await resend();
  assert.match(mail.html, /\/forgot-password/);
});

test("pending resend rotates the link only after cooldown", async () => {
  record = fixture("pending");
  await resend();
  const first = linkToken();
  await resend();
  assert.equal(mail, null);
  endCooldown();
  await resend();
  assert.ok(linkToken() !== first);
  assert.equal((await redeem(first)).status, 400);
});

test("completed, inactive and missing accounts get the same response without mail", async () => {
  record = fixture("verified");
  record.passwordSetupRequired = false;
  const accepted = await resend();
  assert.equal(mail, null);
  record.isActive = false;
  record.passwordSetupRequired = true;
  assert.deepEqual(await resend(), accepted);
  assert.equal(mail, null);
  record = null;
  assert.deepEqual(await resend(), accepted);
  assert.equal(mail, null);
});

// ========================================
// JWT SESSION HELPER
// ========================================

function session(version = 0) {
  return (
    "token=" +
    jwt.sign(
      {
        userId: record._id,
        sessionVersion: version,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "5m",
      },
    )
  );
}

// ========================================
// TEST 5-11 - LOGIN AND PROTECTED ROUTES
// ========================================

for (const [status, active, expected] of [
  ["pending", true, 403],
  ["verified", true, 200],
  ["legacy", true, 200],
  [undefined, true, 200],
  [null, true, 403],
  ["verified", false, 401],
  ["pending", false, 401],
]) {
  test(`login and protected route: ${status}, active=${active}`, async () => {
    record = fixture(status, active);

    const login = await request("login", credentials);

    assert.equal(login.status, expected);

    assert.equal(Boolean(login.cookie), expected === 200);

    const cookie = login.cookie?.split(";")[0] ?? session();

    assert.equal((await request("me", undefined, cookie)).status, expected);
  });
}

// ========================================
// TEST 12 - INVALID CREDENTIALS
// ========================================

test("invalid credentials and revoked sessions take precedence over pending status", async () => {
  record = fixture("pending");

  const login = await request("login", {
    ...credentials,
    password: "incorrect",
  });

  assert.equal(login.status, 401);

  assert.equal((await request("me", undefined, session(1))).status, 401);

  assert.equal((await request("me")).status, 401);
});

// ========================================
// TEST 13 - LEGACY ACCOUNT PROTECTION
// ========================================

test("old records stay missing until migration and excluded fields fail closed", () => {
  const old = User.hydrate(fixture(undefined));

  assert.equal(old.emailVerificationStatus, undefined);

  assert.equal(old.$getChanges().$set?.emailVerificationStatus, undefined);

  const projected = User.hydrate(fixture(undefined), {
    emailVerificationStatus: 0,
  });

  assert.throws(() => requireVerifiedEmail(projected), /verify your email/);

  assert.equal(new User().emailVerificationStatus, "pending");
});

// ========================================
// VERIFICATION TOKEN HELPERS
// ========================================

const linkToken = () => mail.text.match(/verify-email#token=([a-f0-9]{64})/)[1];

const redeem = (token, cookie) => request("verify-email", { token }, cookie);

// ========================================
// TEST 14 - CONCURRENT VERIFICATION
// ========================================

test("two concurrent redemptions yield one success, clear the link and allow normal login", async () => {
  const signup = await request("register", registration);

  const cookie = signup.cookie.split(";")[0];

  const token = linkToken();

  assert.ok(!cookie.includes(token));

  const oldSession = session();

  const start = Date.now();

  const results = await Promise.all([
    redeem(token, cookie),
    redeem(token, cookie),
  ]);

  assert.deepEqual(results.map((result) => result.status).sort(), [200, 400]);

  const success = results.find((result) => result.status === 200);

  assert.deepEqual(success.body, {
    success: true,
    message: "Email verified. Please sign in.",
    data: {
      passwordSetupRequired: false,
    },
  });

  assert.ok(success.cookie?.startsWith("flowpilot-registration=;"));

  assert.equal(record.emailVerificationStatus, "verified");

  assert.ok(
    record.emailVerifiedAt.getTime() >= start &&
      record.emailVerifiedAt <= new Date(),
  );

  for (const field of ["TokenHash", "ExpiresAt", "SentAt"]) {
    assert.ok(!Object.hasOwn(record, "emailVerification" + field));
  }

  // Prevent token reuse
  assert.equal((await redeem(token, cookie)).status, 400);

  // Previous session must be invalid
  assert.equal((await request("me", undefined, oldSession)).status, 401);

  const login = await request("login", credentials);

  assert.equal(login.status, 200);

  assert.ok(login.cookie.startsWith("token="));

  assert.equal(
    (await request("me", undefined, login.cookie.split(";")[0])).status,
    200,
  );
});

// ========================================
// TEST 15 - DIFFERENT BROWSER VERIFICATION
// ========================================

test(
  "token alone verifies email without activating a stranger's password",
  {
    timeout: 10000,
  },
  async () => {
    record = fixture("pending");

    await sendVerificationEmail(record._id);

    const verified = await redeem(linkToken());

    assert.equal(verified.status, 200);

    assert.equal(verified.cookie, null);

    assert.equal(verified.body.data.passwordSetupRequired, true);

    assert.match(verified.body.message, /Forgot Password/);

    assert.equal(record.emailVerificationStatus, "verified");

    assert.equal((await request("login", credentials)).status, 401);

    const sent = Promise.withResolvers();

    delivery = () => sent.resolve(mail.text);

    const forgot = await request("forgot-password", {
      email: credentials.email,
    });

    assert.equal(forgot.status, 202);

    const token = (await sent.promise).match(
      /reset-password#token=([a-f0-9]{64})/,
    )[1];

    delivery = null;

    const newPassword = "Owner-password-17";

    const reset = await request("reset-password", {
      token,
      newPassword,
      confirmPassword: newPassword,
    });

    assert.equal(reset.status, 200);

    assert.equal(record.passwordSetupRequired, undefined);

    // Old password must fail
    assert.equal((await request("login", credentials)).status, 401);

    // New password must work
    assert.equal(
      (
        await request("login", {
          ...credentials,
          password: newPassword,
        })
      ).status,
      200,
    );
  },
);

// ========================================
// TEST 16 - INVALID BROWSER PROOF
// ========================================

test("another registration's browser proof cannot authorize this password", async () => {
  record = fixture("pending");

  const other = await sendVerificationEmail(record._id);

  assert.ok(other.registrationProof);

  // Create a separate registration fixture
  record = fixture("pending");

  const current = await sendVerificationEmail(record._id);

  assert.ok(current.registrationProof);

  assert.notEqual(other.registrationProof, current.registrationProof);

  const result = await redeem(
    linkToken(),
    "flowpilot-registration=" + other.registrationProof,
  );

  assert.equal(result.status, 200);

  assert.equal(result.body.data.passwordSetupRequired, true);

  assert.equal(record.passwordSetupRequired, true);
});

// ========================================
// TEST 17 - INVALID VERIFICATION LINKS
// ========================================

test("expired, mismatched, inactive and non-pending links fail identically without mutation", async () => {
  record = fixture("pending");

  await sendVerificationEmail(record._id);

  const token = linkToken();

  const original = { ...record };

  for (const patch of [
    {
      emailVerificationExpiresAt: new Date(Date.now() - 1),
    },
    {
      emailVerificationTokenHash: "0".repeat(64),
    },
    {
      isActive: false,
    },
    {
      emailVerificationStatus: "verified",
    },
    {
      emailVerificationStatus: "legacy",
    },
  ]) {
    record = {
      ...original,
      ...patch,
    };

    const before = JSON.stringify(record);

    const reply = await redeem(token);

    assert.equal(reply.status, 400);

    assert.deepEqual(reply.body, {
      success: false,
      message: "Invalid or expired email verification link.",
      errors: [],
    });

    // Invalid requests must not modify database records
    assert.ok(JSON.stringify(record) === before);
  }
});

// ========================================
// TEST 18 - ZOD VALIDATION AND RATE LIMIT
// ========================================

test("Zod rejects malformed bodies and the IP limiter runs before validation", async () => {
  const bodies = [
    {},
    { token: null },
    { token: 1 },
    { token: ["abc"] },
    { token: { $ne: null } },
    { token: "A".repeat(64) },
    { token: "a".repeat(63) },
    { token: "a".repeat(65) },
    { token: "g".repeat(64) },
    { token: " " },
  ];

  for (const body of bodies) {
    const reply = await request("verify-email", body);

    assert.equal(reply.status, 400);

    assert.equal(reply.body.message, "Validation failed");
  }

  assert.equal((await redeem("a".repeat(64))).status, 429);
});
