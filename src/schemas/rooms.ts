import { z } from "zod";

export const roomSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  capacity: z.number().int(),
  location: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export const createRoomSchema = z.object({
  name: z.string().trim().min(1).max(100),
  capacity: z.number().int().min(1).max(1000),
  location: z.string().trim().max(200).optional(),
});

export const roomIdParamSchema = z.object({
  id: z.uuid(),
});

export const roomAvailabilityQuerySchema = z
  .object({
    from: z.iso.datetime(),
    to: z.iso.datetime(),
  })
  .refine((d) => new Date(d.from) < new Date(d.to), {
    message: "to must be after from",
    path: ["to"],
  });

export const roomAvailabilityResponseSchema = z.object({
  roomId: z.uuid(),
  available: z.boolean(),
  conflicts: z.array(
    z.object({ id: z.uuid(), startTime: z.iso.datetime(), endTime: z.iso.datetime() }),
  ),
});

export const updateRoomSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    capacity: z.number().int().min(1).max(1000).optional(),
    location: z.string().trim().max(200).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field must be provided.",
  });

export type Room = z.infer<typeof roomSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type RoomIdParam = z.infer<typeof roomIdParamSchema>;
export type RoomAvailabilityQuery = z.infer<typeof roomAvailabilityQuerySchema>;
export type RoomAvailabilityResponse = z.infer<typeof roomAvailabilityResponseSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
