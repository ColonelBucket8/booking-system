import { Hono } from "hono";
import type { AppEnv } from "../types.js";
import { z } from "zod";
import { defineHandler } from "hono/handler";

const createBookingSchema = z.object({
  roomId: z.string().min(1),
  startTime: z.iso.datetime(),
  endTime: z.iso.datetime(),
  notes: z.string().max(500).optional(),
});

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

bookings.post(
  "/",
  defineHandler({ json: createBookingSchema })<AppEnv>(async (c, { json }) => {
    const userId = c.get("jwtPayload").sub;
    return c.json({ userId, created: json }, 201);
  }),
);

bookings.delete("/:id", (c) => c.body(null, 204));
