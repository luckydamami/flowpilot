export const passwordChangedEmail = () => {
  const subject = "FlowPilot — Your password has been changed";

  const changedAt = new Date().toUTCString();

  const text = `
Your FlowPilot account password has been changed successfully.

Date and Time: ${changedAt}

If you did not make this change, reset your password immediately
and secure your email account.

FlowPilot
Plan. Collaborate. Deliver.
  `;

  const html = `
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
          padding: 24px;
          text-align: center;
          color: #ffffff;
        ">
          <h1 style="margin: 0;">FlowPilot</h1>
          <p>Plan. Collaborate. Deliver.</p>
        </div>

        <div style="padding: 28px;">

          <h2 style="color: #0f172a;">
            Password Changed Successfully
          </h2>

          <p style="color: #475569; line-height: 1.7;">
            Your FlowPilot account password has been
            changed successfully.
          </p>

          <div style="
            background-color: #f1f5f9;
            padding: 16px;
            border-radius: 8px;
            color: #334155;
          ">
            <strong>Date and Time</strong>
            <br>
            ${changedAt}
          </div>

          <div style="
            margin-top: 20px;
            padding: 16px;
            background-color: #fef2f2;
            color: #991b1b;
            border-radius: 8px;
          ">
            <strong>Wasn't you?</strong>

            <p>
              If you did not make this change,
              reset your password immediately and
              secure your email account.
            </p>
          </div>

          <p style="color: #475569; line-height: 1.7;">
            If you made this change, no further
            action is required.
          </p>

        </div>

        <div style="
          background-color: #f8fafc;
          padding: 18px;
          text-align: center;
          color: #64748b;
          font-size: 12px;
        ">
          © ${new Date().getFullYear()} FlowPilot.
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
