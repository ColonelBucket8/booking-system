import { defineMiddleware } from "hono/handler";
import type { AppEnv } from "../types.js";

export const requireAuth = defineMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header("Authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : undefined;

  if (!token) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  c.set("userId", token);
  await next();
});
