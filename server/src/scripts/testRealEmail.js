import "dotenv/config";

import createEmailTransporter from "../config/email.js";
import { sendEmail } from "../services/emailService.js";

const testRealEmail = async () => {
  try {
    if (process.env.NODE_ENV !== "development") {
      throw new Error("Real email testing is allowed only in development");
    }

    if (process.env.EMAIL_TRANSPORT !== "smtp") {
      throw new Error("SMTP transport is required");
    }

    console.log("\nStarting Real Email Test...\n");

    // Verify SMTP connection
    const transporter = createEmailTransporter();

    await transporter.verify();

    console.log("✓ SMTP connection verified");

    // Send test email to your own inbox
    const result = await sendEmail({
      to: process.env.SMTP_USER,

      subject: "FlowPilot — Email Service Successfully Connected",

      text: "Congratulations! Your FlowPilot email service is working successfully.",

      html: `
        <div style="
          background-color: #f1f5f9;
          padding: 32px 16px;
          font-family: Arial, sans-serif;
        ">

          <div style="
            max-width: 520px;
            margin: auto;
            background-color: #ffffff;
            border-radius: 16px;
            overflow: hidden;
          ">

            <div style="
              background-color: #4f46e5;
              padding: 28px;
              text-align: center;
            ">

              <h1 style="color: #ffffff; margin: 0;">
                FlowPilot
              </h1>

              <p style="color: #e0e7ff;">
                Plan. Collaborate. Deliver.
              </p>

            </div>

            <div style="padding: 32px;">

              <h2 style="color: #0f172a;">
                Email Service Connected!
              </h2>

              <p style="color: #475569; line-height: 1.7;">
                Congratulations! Your FlowPilot email
                service has been configured successfully.
              </p>

              <p style="color: #475569; line-height: 1.7;">
                This is a test email sent using
                Node.js, Nodemailer and Gmail SMTP.
              </p>

              <div style="
                background-color: #dcfce7;
                color: #166534;
                padding: 14px;
                border-radius: 8px;
                text-align: center;
                font-weight: bold;
              ">
                Email delivery test successful
              </div>

            </div>

            <div style="
              padding: 20px;
              text-align: center;
              background-color: #f8fafc;
              color: #64748b;
              font-size: 12px;
            ">
              © ${new Date().getFullYear()} FlowPilot.
              All rights reserved.
            </div>

          </div>
        </div>
      `,
    });

    if (result.success) {
      console.log("✓ Email accepted by SMTP server");
      console.log("✓ Message ID generated");
      console.log("\nCheck your Gmail inbox and spam folder.");
    }
  } catch (error) {
    console.error("\nReal Email Test Failed!");

    if (error.code === "EAUTH") {
      console.error("SMTP authentication failed. Check App Password.");
    } else {
      console.error("Check SMTP configuration and network connection.");
    }

    process.exitCode = 1;
  }
};

testRealEmail();
