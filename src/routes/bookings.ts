import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import {
  bookingIdParamSchema,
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

bookings.get(
  "/:id",
  defineHandler({ param: bookingIdParamSchema })<AppEnv>((c, { param }) => {
    const userId = c.get("jwtPayload").sub;
    return {
      id: param.id,
      userId,
      roomId: "room-1",
      status: "pending",
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 3600_000).toISOString(),
      notes: null,
      createdAt: new Date().toISOString(),
    };
  }),
);

bookings.post(
  "/",
  defineHandler({ json: createBookingSchema })<AppEnv>(async (c, { json }) => {
    const userId = c.get("jwtPayload").sub;
    return c.json({ userId, created: json }, 201);
  }),
);

bookings.delete(
  "/:id",
  defineHandler({ param: bookingIdParamSchema })<AppEnv>((c) => {
    return null;
  }),
);
