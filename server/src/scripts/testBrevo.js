import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";

import createEmailTransporter from "../config/email.js";

process.env.NODE_ENV = "test";

const mailOptions = {
  from: {
    name: "FlowPilot",
    address: "sender@example.com",
  },
  to: "receiver@example.com",
  subject: "FlowPilot Test Email",
  text: "Testing Brevo integration",
  html: "<h1>Testing Brevo integration</h1>",
};

beforeEach(() => {
  process.env.EMAIL_TRANSPORT = "brevo";
  process.env.BREVO_API_KEY = "mock-test-api-key";
});

// Test 1
test("Brevo transporter created successfully", () => {
  const transporter = createEmailTransporter();

  assert.equal(typeof transporter.sendMail, "function");
});

// Test 2
test("Missing API key rejected", () => {
  delete process.env.BREVO_API_KEY;

  assert.throws(() => createEmailTransporter(), /BREVO_API_KEY is required/);
});

// Test 3
test("Empty API key rejected", () => {
  process.env.BREVO_API_KEY = "   ";

  assert.throws(() => createEmailTransporter(), /BREVO_API_KEY is required/);
});

// Test 4
test("Brevo API request and payload verified", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    assert.equal(options.method, "POST");

    assert.equal(options.headers["api-key"], "mock-test-api-key");

    assert.equal(options.headers["Content-Type"], "application/json");

    const body = JSON.parse(options.body);

    assert.equal(body.sender.name, mailOptions.from.name);
    assert.equal(body.sender.email, mailOptions.from.address);
    assert.equal(body.to[0].email, mailOptions.to);
    assert.equal(body.subject, mailOptions.subject);
    assert.equal(body.textContent, mailOptions.text);
    assert.equal(body.htmlContent, mailOptions.html);

    return Response.json({ messageId: "mock-message-id" }, { status: 201 });
  });

  const transporter = createEmailTransporter();

  const result = await transporter.sendMail(mailOptions);

  assert.equal(result.messageId, "mock-message-id");
});

// Test 5
test("Invalid API key response handled", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ message: "Unauthorized" }, { status: 401 }),
  );

  const transporter = createEmailTransporter();

  await assert.rejects(
    transporter.sendMail(mailOptions),
    /Brevo email delivery failed/,
  );
});

// Test 6
test("Rate limit response handled", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ message: "Too many requests" }, { status: 429 }),
  );

  const transporter = createEmailTransporter();

  await assert.rejects(
    transporter.sendMail(mailOptions),
    /Brevo email delivery failed/,
  );
});

// Test 7
test("Missing message ID rejected", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({}, { status: 201 }),
  );

  const transporter = createEmailTransporter();

  await assert.rejects(
    transporter.sendMail(mailOptions),
    /Brevo message ID missing/,
  );
});

// Test 8
test("Network failure handled", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Network failure");
  });

  const transporter = createEmailTransporter();

  await assert.rejects(transporter.sendMail(mailOptions), /Network failure/);
});

// Test 9
test("Invalid email transport rejected", () => {
  process.env.EMAIL_TRANSPORT = "invalid";

  assert.throws(() => createEmailTransporter(), /EMAIL_TRANSPORT/);
});

// Test 10
test("Production stream transport blocked", () => {
  process.env.NODE_ENV = "production";
  process.env.EMAIL_TRANSPORT = "stream";

  assert.throws(
    () => createEmailTransporter(),
    /Stream email transport is not allowed/,
  );
});
