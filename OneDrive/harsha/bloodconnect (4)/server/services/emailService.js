import nodemailer from "nodemailer";
import { env, isSmtpConfigured } from "../config/env.js";
async function sendEmailNotification(params) {
  if (!isSmtpConfigured()) {
    return {
      configured: false,
      delivered: false,
      note: "SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured; email delivery skipped."
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass
      }
    });
    await transporter.sendMail({
      from: env.smtp.from,
      to: params.to,
      subject: params.subject,
      text: params.text
    });
    return {
      configured: true,
      delivered: true,
      note: "Email dispatched via configured SMTP server."
    };
  } catch (err) {
    console.error("[BloodConnect Email] SMTP delivery failed:", err);
    return {
      configured: true,
      delivered: false,
      note: "SMTP delivery failed. Verify SMTP credentials in environment variables."
    };
  }
}
export {
  sendEmailNotification
};
