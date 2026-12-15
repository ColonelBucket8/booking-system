import { z } from "zod";

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const bookingSchema = z.object({
  id: z.string(),
  userId: z.string(),
  roomId: z.string(),
  status: z.enum(BOOKING_STATUSES),
  startTime: z.iso.datetime(),
  endTime: z.iso.datetime(),
  notes: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export const createBookingSchema = z
  .object({
    roomId: z.string().min(1),
    startTime: z.iso.datetime(),
    endTime: z.iso.datetime(),
    notes: z.string().max(500).optional(),
  })
  .refine((d) => new Date(d.endTime) > new Date(d.startTime), {
    message: "endTime must be after startTime",
    path: ["endTime"],
  });

export const listBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  roomId: z.string().min(1).optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listBookingsResponseSchema = z.object({
  items: z.array(bookingSchema),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
});

export const bookingIdParamSchema = z.object({
  id: z.uuid(),
});

export const updateBookingSchema = z
  .object({
    roomId: z.string().min(1).optional(),
    status: z.enum(BOOKING_STATUSES).optional(),
    startTime: z.iso.datetime().optional(),
    endTime: z.iso.datetime().optional(),
    notes: z.string().max(500).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field must be provided.",
  })
  .refine((d) => !d.startTime || !d.endTime || new Date(d.endTime) > new Date(d.startTime), {
    message: "endTime must be after startTime",
    path: ["endTime"],
  });

export type Booking = z.infer<typeof bookingSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export type ListBookingsResponse = z.infer<typeof listBookingsResponseSchema>;
export type BookingIdParam = z.infer<typeof bookingIdParamSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
