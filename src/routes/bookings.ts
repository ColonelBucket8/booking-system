import {
  bookingIdParamSchema,
  bookingSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  listBookingsResponseSchema,
} from "../schemas/bookings.js";
import type { AppEnv } from "../types.js";
import {
  createBooking,
  deleteBooking,
  getBookingById,
  listBookings,
} from "../services/bookings.js";
import { createFactory } from "hono/factory";

const factory = createFactory<AppEnv>();
export const bookings = factory.createApp();

bookings.get(
  "/",
  factory.defineHandler({
    query: listBookingsQuerySchema,
    response: listBookingsResponseSchema,
  })((c, { query }) => {
    const userId = c.get("jwtPayload").sub;
    return listBookings(userId, query);
  }),
);

bookings.get(
  "/:id",
  factory.defineHandler({ param: bookingIdParamSchema, response: bookingSchema })(
    (c, { param }) => {
      const userId = c.get("jwtPayload").sub;
      return getBookingById(userId, param.id);
    },
  ),
);

bookings.post(
  "/",
  factory.defineHandler({ json: createBookingSchema, response: bookingSchema })(
    async (c, { json }) => {
      const userId = c.get("jwtPayload").sub;
      c.status(201);
      return createBooking(userId, json);
    },
  ),
);

bookings.delete(
  "/:id",
  factory.defineHandler({ param: bookingIdParamSchema })(async (c, { param }) => {
    const userId = c.get("jwtPayload").sub;
    await deleteBooking(userId, param.id);
    return null;
  }),
);
