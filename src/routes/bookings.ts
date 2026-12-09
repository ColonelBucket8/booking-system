import { Hono } from "hono";
import type { AppEnv } from "../types.js";

export const bookings = new Hono<AppEnv>();

bookings.get("/", (c) => {
  const payload = c.get("jwtPayload");
  return c.json({ userId: payload.sub, bookings: [] });
});

bookings.get("/:id", (c) => {
  const id = c.req.param("id");
  const status = c.req.query("status");
  return c.json({ id, status });
});

bookings.post("/", async (c) => {
  const body = await c.req.json();
  return c.json({ created: body }, 201);
});

bookings.delete("/:id", (c) => c.body(null, 204));
