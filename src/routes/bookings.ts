import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import {
  createBookingSchema,
  listBookingsQuerySchema,
  listBookingsResponseSchema,
} from "../schemas/bookings.js";
import type { AppEnv } from "../types.js";

export const bookings = new Hono<AppEnv>();

bookings.get(
  "/",
  defineHandler({
    query: listBookingsQuerySchema,
    response: listBookingsResponseSchema,
  })<AppEnv>((_c, { query }) => {
    return {
      items: [],
      page: query.page,
      limit: query.limit,
      total: 0,
    };
  }),
);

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
