import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import { emailService } from "./email.service";
import { logger } from "../utils/logger";

const TOKEN_TTL_MS = 30 * 60 * 1000;

const GENERIC_FORGOT_MESSAGE =
  "If an account exists, a password reset link has been sent.";

export const passwordResetService = {
  async deleteExpiredTokens() {
    await prisma.passwordResetToken.deleteMany({
      where: { expiryDate: { lt: new Date() } },
    });
  },

  async createResetToken(email: string) {
    await this.deleteExpiredTokens();

    const normalized = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: normalized } });

    // Never reveal whether the account exists.
    if (!user || !user.isActive) {
      return { message: GENERIC_FORGOT_MESSAGE };
    }

    // One active token per user.
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    const token = randomUUID();
    const expiryDate = new Date(Date.now() + TOKEN_TTL_MS);

    await prisma.passwordResetToken.create({
      data: {
        token,
        userId: user.id,
        expiryDate,
      },
    });

    try {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        firstName: user.firstName,
        token,
      });
    } catch (err) {
      logger.error({ err, userId: user.id }, "Failed to send password reset email");
      // Still return generic message; remove token so it cannot be used without delivery
      // only if SMTP was configured and failed — keep token when logged in dev.
      if (emailService.isConfigured()) {
        await prisma.passwordResetToken.deleteMany({ where: { token } });
        throw new AppError(
          503,
          "Unable to send reset email right now. Please try again later."
        );
      }
    }

    return { message: GENERIC_FORGOT_MESSAGE };
  },

  async validateToken(token: string) {
    await this.deleteExpiredTokens();

    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || record.expiryDate.getTime() < Date.now()) {
      if (record) {
        await prisma.passwordResetToken.delete({ where: { id: record.id } });
      }
      throw new AppError(400, "This password reset link has expired.");
    }

    if (!record.user.isActive) {
      throw new AppError(400, "This password reset link has expired.");
    }

    return record;
  },

  async resetPassword(token: string, newPassword: string) {
    const record = await this.validateToken(token);

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.delete({ where: { id: record.id } }),
      // Force re-login on all devices after password change.
      prisma.refreshToken.deleteMany({ where: { userId: record.userId } }),
    ]);

    return { message: "Password updated successfully." };
  },
};
