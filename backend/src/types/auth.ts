export type Role = "ADMIN" | "FARMER" | "AGRONOMIST" | "VIEWER";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}
