import { createFactory } from "hono/factory";
import { z } from "zod";
import {
  createRoomSchema,
  roomAvailabilityQuerySchema,
  roomAvailabilityResponseSchema,
  roomIdParamSchema,
  roomSchema,
  updateRoomSchema,
} from "../schemas/rooms.js";
import {
  createRoom,
  deleteRoom,
  getRoomAvailability,
  getRoomById,
  listRooms,
  updateRoom,
} from "../services/rooms.js";
import type { AppEnv } from "../types.js";

const factory = createFactory<AppEnv>();
export const rooms = factory.createApp();

rooms.get(
  "/",
  factory.defineHandler({ response: z.array(roomSchema) })(() => {
    return listRooms();
  }),
);

rooms.get(
  "/:id",
  factory.defineHandler({
    param: roomIdParamSchema,
    response: roomSchema,
  })((_c, { param }) => {
    return getRoomById(param.id);
  }),
);

rooms.get(
  "/:id/availability",
  factory.defineHandler({
    param: roomIdParamSchema,
    query: roomAvailabilityQuerySchema,
    response: roomAvailabilityResponseSchema,
  })((_c, { param, query }) => {
    return getRoomAvailability(param.id, query);
  }),
);

rooms.post(
  "/",
  factory.defineHandler({
    json: createRoomSchema,
    response: roomSchema,
  })(async (c, { json }) => {
    c.status(201);
    return createRoom(json);
  }),
);

rooms.patch(
  "/:id",
  factory.defineHandler({
    param: roomIdParamSchema,
    json: updateRoomSchema,
    response: roomSchema,
  })((_c, { param, json }) => {
    return updateRoom(param.id, json);
  }),
);

rooms.delete(
  "/:id",
  factory.defineHandler({ param: roomIdParamSchema })(async (_c, { param }) => {
    await deleteRoom(param.id);
    return null;
  }),
);
