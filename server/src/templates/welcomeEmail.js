export const welcomeEmail = (passwordSetupRequired) => {
  const url = new URL(
    passwordSetupRequired ? "/forgot-password" : "/login",
    process.env.CLIENT_URL,
  );

  const local =
    process.env.NODE_ENV === "development" &&
    url.protocol === "http:" &&
    url.hostname === "localhost";

  if ((!local && url.protocol !== "https:") || url.username || url.password) {
    throw new Error("Invalid CLIENT_URL");
  }

  const link = url.href;

  const subject = "Welcome to FlowPilot — Email verified successfully";

  const buttonText = passwordSetupRequired ? "Set Password" : "Login";

  const intro =
    "Welcome to FlowPilot! Your email address has been successfully verified.";

  const description = passwordSetupRequired
    ? "Before signing in, please set a secure password for your account."
    : "Your account is ready. You can now sign in using your registered email address and password.";

  const instructions = passwordSetupRequired
    ? "Click Set Password, enter your registered email address and request a password reset link. Open the new email to create your password."
    : "Start managing your projects, organizing tasks and collaborating with your team.";

  const securityNotice =
    "If you did not create this account, please contact support.";

  // Plain text version
  const text = [
    intro,
    description,
    instructions,
    buttonText,
    link,
    securityNotice,
    "FlowPilot",
    "Plan. Collaborate. Deliver.",
  ].join("\n\n");

  // HTML version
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

          <div style="
            width: 56px;
            height: 56px;
            line-height: 56px;
            background: #dcfce7;
            color: #15803d;
            border-radius: 50%;
            font-size: 30px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
          ">
            &#10003;
          </div>

          <h1 style="
            font-size: 24px;
            margin: 0 0 12px;
            color: #0f172a;
          ">
            Welcome to FlowPilot!
          </h1>

          <p style="color: #15803d; font-weight: bold;">
            Your email has been successfully verified.
          </p>

          <p>${description}</p>

          <p style="color: #475569;">
            ${instructions}
          </p>

          <!-- Action Button -->
          <div style="margin: 24px 0;">

            <a
              href="${link}"
              style="
                display: inline-block;
                background: #4f46e5;
                color: #ffffff;
                padding: 12px 24px;
                border-radius: 8px;
                font-weight: bold;
                text-decoration: none;
              "
            >
              ${buttonText}
            </a>

          </div>

          <!-- Alternative Link -->
          <p style="font-size: 14px;">
            Button not working? Open this link in your browser.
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

          <hr style="
            border: none;
            border-top: 1px solid #e2e8f0;
            margin: 24px 0;
          ">

          <!-- Security Notice -->
          <p style="
            color: #64748b;
            font-size: 13px;
          ">
            ${securityNotice}
          </p>

          <p style="
            color: #475569;
            font-size: 14px;
          ">
            Best regards,<br>
            <strong>Team FlowPilot</strong>
          </p>

        </div>

        <!-- Footer -->
        <div style="
          background: #f8fafc;
          padding: 16px;
          text-align: center;
          color: #64748b;
          font-size: 12px;
        ">
          &copy; ${new Date().getFullYear()} FlowPilot.
          All rights reserved.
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
