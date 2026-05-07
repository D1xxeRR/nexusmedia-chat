import nodemailer from "nodemailer";

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("SMTP_USER / SMTP_PASS are not set in backend .env");
  }
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
};

export const sendPasswordResetEmail = async ({ to, resetUrl, fullName }) => {
  const t = getTransporter();
  const appName = "Diplom Chat";

  await t.sendMail({
    from: `"${appName}" <${process.env.SMTP_USER}>`,
    to,
    subject: `Reset your ${appName} password`,
    text: `Hi ${fullName || ""},\n\nYou (or someone else) requested a password reset.\nClick the link below to set a new password (valid for 30 minutes):\n\n${resetUrl}\n\nIf you didn't request this, just ignore this email.`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px;">Reset your password</h2>
        <p>Hi ${fullName || ""},</p>
        <p>You (or someone else) requested a password reset for your <b>${appName}</b> account.</p>
        <p>Click the button below to set a new password. This link is valid for <b>30 minutes</b>.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #570df8; color: white; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Reset password
          </a>
        </p>
        <p style="color: #666; font-size: 12px;">If the button doesn't work, copy this URL into your browser:<br/>${resetUrl}</p>
        <p style="color: #666; font-size: 12px; margin-top: 24px;">If you didn't request this, just ignore this email — your password won't change.</p>
      </div>
    `,
  });
};
