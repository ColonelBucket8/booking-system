import { defineMiddleware } from "hono/handler";

export const timing = defineMiddleware(async (c, next) => {
  const start = Date.now();
  await next();
  c.header("X-Response-Time", `${Date.now() - start}ms`);
});
