import { api } from "@/lib/http";
import type { ApiSuccess, AuthResponse, User } from "@/types";

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

export const authApi = {
  login(payload: LoginPayload) {
    return api.post<ApiSuccess<AuthResponse>>("/auth/login", payload);
  },
  register(payload: RegisterPayload) {
    return api.post<ApiSuccess<AuthResponse>>("/auth/register", payload);
  },
  me() {
    return api.get<ApiSuccess<User>>("/auth/me");
  },
  logout() {
    return api.post<ApiSuccess<null>>("/auth/logout", {});
  },
  refresh(refreshToken: string) {
    return api.post<ApiSuccess<{ accessToken: string; refreshToken: string }>>(
      "/auth/refresh",
      { refreshToken }
    );
  },
  forgotPassword(email: string) {
    return api.post<{ success: true; message: string }>(
      "/auth/forgot-password",
      { email }
    );
  },
  resetPassword(token: string, newPassword: string) {
    return api.post<{ success: true; message: string }>(
      "/auth/reset-password",
      { token, newPassword }
    );
  },
};
