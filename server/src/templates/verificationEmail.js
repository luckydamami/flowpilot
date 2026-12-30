import { VERIFICATION_TTL_MS } from "../utils/emailVerificationToken.js";

export const verificationEmail = (token) => {
  // Validate token format
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new TypeError("Invalid verification token format");
  }

  // Generate verification URL
  const url = new URL("/verify-email", process.env.CLIENT_URL);

  const local =
    process.env.NODE_ENV === "development" &&
    url.protocol === "http:" &&
    url.hostname === "localhost";

  if ((!local && url.protocol !== "https:") || url.username || url.password) {
    throw new Error("Invalid CLIENT_URL");
  }

  url.hash = "token=" + token;

  const link = url.href;

  // Calculate expiration hours
  const hours = VERIFICATION_TTL_MS / 3600000;

  // Email content
  const subject = "Verify your FlowPilot email address";

  const intro =
    "Welcome to FlowPilot! Confirm your email to finish setting up your account.";

  const notice = `This link expires in ${hours} hours and can be used only once.`;

  const help = "If you didn't create a FlowPilot account, ignore this email.";

  // Plain text version
  const text = [intro, link, notice, help].join("\n\n");

  // HTML email template
  const html = `
    <div style="
      background: #f1f5f9;
      padding: 24px 12px;
      font-family: Arial, sans-serif;
    ">

      <div style="
        max-width: 520px;
        margin: auto;
        background: #ffffff;
        color: #0f172a;
        border-radius: 16px;
        overflow: hidden;
      ">

        <!-- Brand Header -->
        <div style="
          background: #4f46e5;
          color: #ffffff;
          padding: 24px;
          text-align: center;
        ">

          <strong style="font-size: 24px;">
            FlowPilot
          </strong>

          <br>

          Plan. Collaborate. Deliver.

        </div>

        <!-- Email Content -->
        <div style="
          padding: 24px;
          line-height: 1.6;
        ">

          <h1 style="font-size: 22px;">
            Verify your email
          </h1>

          <p>${intro}</p>

          <!-- Verification Button -->
          <a
            href="${link}"
            style="
              display: inline-block;
              background: #4f46e5;
              color: #ffffff;
              padding: 12px 20px;
              border-radius: 8px;
              font-weight: bold;
              text-decoration: none;
            "
          >
            Verify Email
          </a>

          <!-- Expiration Notice -->
          <p>${notice}</p>

          <!-- Alternative Link -->
          <p>
            Button not working? Copy this link into your browser:
          </p>

          <a
            href="${link}"
            style="
              color: #4338ca;
              word-break: break-all;
            "
          >
            ${link}
          </a>

          <!-- Security Notice -->
          <p style="
            color: #475569;
            font-size: 14px;
          ">
            ${help}
          </p>

        </div>
      </div>
    </div>
  `;

  return {
    subject,
    text,
    html,
  };
};
