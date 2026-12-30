export const resetPasswordEmail = (token) => {
  // Validate reset token
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new Error("Invalid reset token");
  }

  // Generate reset URL
  const url = new URL("/reset-password", process.env.CLIENT_URL);

  const local =
    process.env.NODE_ENV === "development" &&
    url.hostname === "localhost" &&
    url.protocol === "http:";

  if ((!local && url.protocol !== "https:") || url.username || url.password) {
    throw new Error("Invalid CLIENT_URL");
  }

  url.hash = "token=" + token;

  const link = url.href;

  // Email subject
  const subject = "Reset your FlowPilot password";

  const notice = "This link expires in 15 minutes and can be used only once.";

  const help = "If you didn't request this, you can ignore this email.";

  // Plain text email
  const text = [subject, link, notice, help].join("\n\n");

  // HTML email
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

        <!-- Header -->
        <div style="
          background: #4f46e5;
          color: #ffffff;
          padding: 24px;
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
            Reset your password
          </h1>

          <p>
            Use the button below to choose a new password.
          </p>

          <!-- Reset Button -->
          <a
            href="${link}"
            style="
              display: inline-block;
              background: #4f46e5;
              color: #ffffff;
              padding: 12px 20px;
              border-radius: 8px;
              text-decoration: none;
              font-weight: bold;
            "
          >
            Reset Password
          </a>

          <!-- Expiration Message -->
          <p>${notice}</p>

          <!-- Fallback Link -->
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
          <p style="color: #475569;">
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
