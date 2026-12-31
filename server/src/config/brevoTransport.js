const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const createBrevoTransporter = () => {
  const apiKey = process.env.BREVO_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is required");
  }

  return {
    async sendMail({ from, to, subject, text, html }) {
      const response = await fetch(BREVO_API_URL, {
        method: "POST",

        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "api-key": apiKey,
        },

        body: JSON.stringify({
          sender: {
            name: from.name,
            email: from.address,
          },

          to: [
            {
              email: to,
            },
          ],

          subject,
          textContent: text,
          htmlContent: html,
        }),

        signal: AbortSignal.timeout(15000),
        redirect: "error",
      });

      if (!response.ok) {
        console.error("Brevo email request failed", {
          status: response.status,
        });

        throw new Error("Brevo email delivery failed");
      }

      const data = await response.json();

      if (!data.messageId) {
        throw new Error("Brevo message ID missing");
      }

      return {
        messageId: data.messageId,
      };
    },
  };
};

export default createBrevoTransporter;
