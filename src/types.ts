import type { JwtVariables } from "hono/jwt";

export type AuthPayload = {
  sub: string;
  email: string;
  iat: number;
  exp: number;
};

export type AppEnv = {
  Variables: JwtVariables<AuthPayload>;
};
