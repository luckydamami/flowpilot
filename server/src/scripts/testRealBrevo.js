import "dotenv/config";

import { sendEmail } from "../services/emailService.js";

const testRealBrevoEmail = async () => {
  try {
    console.log("Starting Brevo real email test...");

    if (process.env.EMAIL_TRANSPORT !== "brevo") {
      throw new Error("EMAIL_TRANSPORT must be brevo");
    }

    if (!process.env.BREVO_API_KEY?.trim()) {
      throw new Error("Brevo API key is missing");
    }

    const recipient = process.argv[2];

    if (!recipient) {
      throw new Error("Recipient email is required");
    }

    const result = await sendEmail({
      to: recipient,

      subject: "FlowPilot — Email Integration Test",

      text: "Your FlowPilot Brevo email integration is working.",

      html: `
        <div style="
          background:#f1f5f9;
          padding:35px 15px;
          font-family:Arial,sans-serif;
        ">
          <div style="
            max-width:550px;
            margin:auto;
            background:#ffffff;
            border-radius:16px;
            overflow:hidden;
          ">
            <div style="
              background:#4f46e5;
              padding:30px;
              text-align:center;
              color:#ffffff;
            ">
              <h1 style="margin:0;">FlowPilot</h1>
              <p>Plan. Collaborate. Deliver.</p>
            </div>

            <div style="padding:30px;">
              <h2 style="color:#16a34a;">
                Email Integration Successful!
              </h2>

              <p style="color:#475569;line-height:1.7;">
                Your FlowPilot application has successfully
                connected to the Brevo Email API.
              </p>

              <p style="color:#475569;">
                This is a test email to verify transactional
                email delivery.
              </p>

              <hr style="border:1px solid #e2e8f0;">

              <p style="color:#64748b;font-size:12px;">
                © 2026 FlowPilot. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      `,
    });

    console.log("Brevo API accepted the email.");
    console.log("Message ID:", result.messageId);
    console.log("Please check your inbox and spam folder.");
  } catch (error) {
    console.error("Brevo email test failed!");
    console.error(error.message);

    process.exitCode = 1;
  }
};

await testRealBrevoEmail();
