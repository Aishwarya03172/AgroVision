import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { userRepository } from "../repositories/user.repository";
import { AppError } from "../utils/app-error";
import type { LoginDto, RegisterDto } from "../dto/auth.dto";

function signTokens(user: { id: string; email: string; role: string }) {
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN } as jwt.SignOptions
  );

  const refreshToken = jwt.sign(
    { sub: user.id },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN } as jwt.SignOptions
  );

  return { accessToken, refreshToken };
}

function sanitize(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  avatarUrl: string | null;
}) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    avatarUrl: user.avatarUrl ?? undefined,
  };
}

export const authService = {
  async register(dto: RegisterDto) {
    const existing = await userRepository.findByEmail(dto.email);
    if (existing) throw new AppError(409, "Email already registered");

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await userRepository.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    const tokens = signTokens(user);
    await userRepository.saveRefreshToken(user.id, tokens.refreshToken);

    return { ...tokens, user: sanitize(user) };
  },

  async login(dto: LoginDto) {
    const user = await userRepository.findByEmail(dto.email);
    if (!user || !user.isActive) throw new AppError(401, "Invalid credentials");

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new AppError(401, "Invalid credentials");

    const tokens = signTokens(user);
    await userRepository.saveRefreshToken(user.id, tokens.refreshToken);

    return { ...tokens, user: sanitize(user) };
  },

  async refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
        sub: string;
      };
      const stored = await userRepository.findRefreshToken(refreshToken);
      if (!stored) throw new AppError(401, "Invalid refresh token");

      const user = await userRepository.findById(payload.sub);
      if (!user) throw new AppError(401, "User not found");

      const tokens = signTokens(user);
      await userRepository.rotateRefreshToken(refreshToken, user.id, tokens.refreshToken);
      return tokens;
    } catch {
      throw new AppError(401, "Invalid refresh token");
    }
  },

  async logout(userId: string) {
    await userRepository.revokeRefreshTokens(userId);
  },

  async me(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, "User not found");
    return sanitize(user);
  },
};
