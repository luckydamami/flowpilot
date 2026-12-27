import nodemailer from "nodemailer";

const createEmailTransporter = () => {
  const {
    NODE_ENV,
    EMAIL_TRANSPORT,
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS,
  } = process.env;

  // Development email testing
  if (EMAIL_TRANSPORT === "stream") {
    if (NODE_ENV === "production") {
      throw new Error("Stream email transport is not allowed in production");
    }

    return nodemailer.createTransport({
      streamTransport: true,
      buffer: true,
      newline: "unix",
    });
  }

  // SMTP email delivery
  if (EMAIL_TRANSPORT === "smtp") {
    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
      throw new Error("SMTP configuration is incomplete");
    }

    const port = Number(SMTP_PORT);

    if (![465, 587].includes(port)) {
      throw new Error("SMTP_PORT must be 465 or 587");
    }

    return nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port === 587,

      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },

      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 30000,

      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }

  throw new Error("EMAIL_TRANSPORT must be either stream or smtp");
};

export default createEmailTransporter;
