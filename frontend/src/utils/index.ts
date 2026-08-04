import type { Role } from "@/types";

const ACCESS_KEY = "agrovision_access_token";
const REFRESH_KEY = "agrovision_refresh_token";

/** Persist JWTs only — user profile is fetched from /auth/me. */
export const tokenStorage = {
  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  setTokens(accessToken: string, refreshToken: string) {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    // Migrate away from legacy user cache if present.
    localStorage.removeItem("agrovision_user");
  },
};

export function roleHomePath(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "AGRONOMIST":
      return "/agronomist/dashboard";
    case "FARMER":
    case "VIEWER":
    default:
      return "/farmer/dashboard";
  }
}

export { cn } from "@/lib/cn";
