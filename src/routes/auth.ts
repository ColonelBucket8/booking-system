import { Hono } from "hono";
import { sign } from "hono/jwt";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

export const auth = new Hono();

auth.post("/login", async (c) => {
  const { email, password } = await c.req.json<{ email?: string; password?: string }>();
  if (!email || !password) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const now = Math.floor(Date.now() / 1000);
  const token = await sign(
    { sub: "user_123", email, iat: now, exp: now + 3600 },
    JWT_SECRET,
    "HS256",
  );

  return c.json({ token });
});
