import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("../../src/config/database", () => ({
  prisma: {
    passwordResetToken: {
      deleteMany: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    refreshToken: {
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn((ops: unknown[]) =>
      Promise.all(ops as Promise<unknown>[])
    ),
  },
}));

vi.mock("../../src/services/email.service", () => ({
  emailService: {
    isConfigured: vi.fn(() => false),
    sendPasswordResetEmail: vi.fn(),
  },
}));

import { prisma } from "../../src/config/database";
import { emailService } from "../../src/services/email.service";
import { passwordResetService } from "../../src/services/password-reset.service";
import { AppError } from "../../src/utils/app-error";

describe("passwordResetService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns generic message when email is unknown", async () => {
    vi.mocked(prisma.passwordResetToken.deleteMany).mockResolvedValue({
      count: 0,
    });
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

    const result =
      await passwordResetService.createResetToken("nobody@example.com");
    expect(result.message).toMatch(/If an account exists/);
    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    expect(emailService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("creates a token and emails when user exists", async () => {
    vi.mocked(prisma.passwordResetToken.deleteMany).mockResolvedValue({
      count: 0,
    });
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "u1",
      email: "farmer@agrovision.ai",
      firstName: "Farmer",
      lastName: "One",
      passwordHash: "hash",
      role: "FARMER",
      avatarUrl: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never);
    vi.mocked(prisma.passwordResetToken.create).mockResolvedValue({} as never);

    const result = await passwordResetService.createResetToken(
      "farmer@agrovision.ai"
    );
    expect(result.message).toMatch(/If an account exists/);
    expect(prisma.passwordResetToken.create).toHaveBeenCalled();
    expect(emailService.sendPasswordResetEmail).toHaveBeenCalled();
  });

  it("rejects expired tokens", async () => {
    vi.mocked(prisma.passwordResetToken.deleteMany).mockResolvedValue({
      count: 0,
    });
    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValue({
      id: "t1",
      token: "00000000-0000-4000-8000-000000000001",
      userId: "u1",
      expiryDate: new Date(Date.now() - 1000),
      createdAt: new Date(),
      user: { isActive: true },
    } as never);
    vi.mocked(prisma.passwordResetToken.delete).mockResolvedValue({} as never);

    await expect(
      passwordResetService.validateToken(
        "00000000-0000-4000-8000-000000000001"
      )
    ).rejects.toBeInstanceOf(AppError);
  });
});
