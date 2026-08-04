import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../config/env";
import { logger } from "../utils/logger";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.MAIL_HOST || !env.MAIL_USERNAME || !env.MAIL_PASSWORD) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.MAIL_HOST,
      port: env.MAIL_PORT ?? 587,
      secure: (env.MAIL_PORT ?? 587) === 465,
      auth: {
        user: env.MAIL_USERNAME,
        pass: env.MAIL_PASSWORD,
      },
    });
  }
  return transporter;
}

export const emailService = {
  isConfigured() {
    return Boolean(env.MAIL_HOST && env.MAIL_USERNAME && env.MAIL_PASSWORD);
  },

  async sendPasswordResetEmail(input: {
    to: string;
    firstName: string;
    token: string;
  }) {
    const resetUrl = `${env.FRONTEND_URL.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(input.token)}`;
    const subject = "Reset your AgroVision AI password";
    const text = `Hello${input.firstName ? ` ${input.firstName}` : ""},

Click the link below to reset your password.

${resetUrl}

This link expires in 30 minutes.

If you didn't request this, ignore this email.

Regards,
AgroVision AI`;

    const html = `<p>Hello${input.firstName ? ` ${input.firstName}` : ""},</p>
<p>Click the link below to reset your password.</p>
<p><a href="${resetUrl}">${resetUrl}</a></p>
<p>This link expires in 30 minutes.</p>
<p>If you didn't request this, ignore this email.</p>
<p>Regards,<br/>AgroVision AI</p>`;

    const mailer = getTransporter();
    if (!mailer) {
      logger.warn(
        { to: input.to, resetUrl },
        "SMTP not configured — password reset link logged for development"
      );
      return { queued: false, logged: true };
    }

    await mailer.sendMail({
      from: env.MAIL_FROM || env.MAIL_USERNAME,
      to: input.to,
      subject,
      text,
      html,
    });

    return { queued: true, logged: false };
  },
};
