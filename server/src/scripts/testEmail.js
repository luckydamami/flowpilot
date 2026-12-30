import assert from "node:assert/strict";

import { sendEmail } from "../services/emailService.js";
import createEmailTransporter from "../config/email.js";

// Isolated testing configuration
process.env.NODE_ENV = "test";
process.env.EMAIL_TRANSPORT = "stream";
process.env.EMAIL_FROM_NAME = "FlowPilot";
process.env.EMAIL_FROM_ADDRESS = "no-reply@flowpilot.example";

const testEmail = async () => {
  try {
    console.log("\nStarting Email Service Tests...\n");

    const emailData = {
      to: "test@example.com",

      subject: "FlowPilot Email Service Test",

      text: "Welcome to FlowPilot!",

      html: `
        <div>
          <h1>Welcome to FlowPilot!</h1>
          <p>Your email service is working successfully.</p>
          <p>Plan. Collaborate. Deliver.</p>
        </div>
      `,
    };

    // Test 1: Email generation
    const result = await sendEmail(emailData);

    assert.equal(result.success, true);

    console.log("✓ Test 1: Email generated successfully");

    // Test 2: Message ID
    assert.ok(result.messageId);

    console.log("✓ Test 2: Message ID generated");

    // Test 3: Email buffer
    assert.ok(Buffer.isBuffer(result.preview));

    console.log("✓ Test 3: Email buffer generated");

    const emailContent = result.preview.toString("utf8");

    // Test 4: Sender verification
    assert.ok(emailContent.includes("no-reply@flowpilot.example"));

    console.log("✓ Test 4: Sender verified");

    // Test 5: Recipient verification
    assert.ok(emailContent.includes("test@example.com"));

    console.log("✓ Test 5: Recipient verified");

    // Test 6: Subject verification
    assert.ok(emailContent.includes("FlowPilot Email Service Test"));

    console.log("✓ Test 6: Subject verified");

    // Test 7: Plain text verification
    assert.ok(emailContent.includes("text/plain"));
    assert.ok(emailContent.includes("Welcome to FlowPilot!"));

    console.log("✓ Test 7: Plain text verified");

    // Test 8: HTML verification
    assert.ok(emailContent.includes("text/html"));
    assert.ok(emailContent.includes("<h1>Welcome to FlowPilot!</h1>"));

    console.log("✓ Test 8: HTML content verified");

    // Test 9: Invalid recipient
    await assert.rejects(
      () =>
        sendEmail({
          ...emailData,
          to: "invalid-email",
        }),
      { statusCode: 400 },
    );

    console.log("✓ Test 9: Invalid email rejected");

    // Test 10: Empty subject
    await assert.rejects(
      () =>
        sendEmail({
          ...emailData,
          subject: "",
        }),
      { statusCode: 400 },
    );

    console.log("✓ Test 10: Empty subject rejected");

    // Test 11: Missing HTML
    await assert.rejects(
      () =>
        sendEmail({
          ...emailData,
          html: "",
        }),
      { statusCode: 400 },
    );

    console.log("✓ Test 11: Empty HTML rejected");

    // Test 12: Invalid transport
    process.env.EMAIL_TRANSPORT = "invalid";

    assert.throws(() => createEmailTransporter(), /EMAIL_TRANSPORT/);

    console.log("✓ Test 12: Invalid transport rejected");

    // Test 13: Missing SMTP configuration
    process.env.EMAIL_TRANSPORT = "smtp";
    process.env.SMTP_HOST = "";
    process.env.SMTP_USER = "";
    process.env.SMTP_PASS = "";

    assert.throws(
      () => createEmailTransporter(),
      /SMTP configuration is incomplete/,
    );

    console.log("✓ Test 13: Missing SMTP configuration rejected");

    // Test 14: Production stream protection
    process.env.NODE_ENV = "production";
    process.env.EMAIL_TRANSPORT = "stream";

    assert.throws(
      () => createEmailTransporter(),
      /Stream email transport is not allowed in production/,
    );

    console.log("✓ Test 14: Production stream protection verified");
    console.log("\nAll 14 Email Service Tests Passed!");
    console.log("No real email was sent.\n");
  } catch (error) {
    console.error("\nEmail Service Test Failed!");
    console.error(error.message);

    process.exitCode = 1;
  }
};

testEmail();
