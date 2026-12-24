import { asc, eq, and, ne, lt, gt } from "drizzle-orm";
import { db } from "../db/index.js";
import { bookingsTable, roomsTable, type RoomRow } from "../db/schema.js";
import type {
  CreateRoomInput,
  Room,
  RoomAvailabilityQuery,
  RoomAvailabilityResponse,
} from "../schemas/rooms.js";
import { HTTPException } from "hono/http-exception";

function toRoom(row: RoomRow): Room {
  return {
    capacity: row.capacity,
    createdAt: row.createdAt.toISOString(),
    id: row.id,
    location: row.location,
    name: row.name,
  };
}

export async function listRooms(): Promise<Room[]> {
  const rows = await db.select().from(roomsTable).orderBy(asc(roomsTable.name));

  return rows.map((row) => toRoom(row));
}

export async function getRoomById(id: string): Promise<Room> {
  const [row] = await db.select().from(roomsTable).where(eq(roomsTable.id, id)).limit(1);

  if (!row) {
    throw new HTTPException(404, { message: "Room not found" });
  }

  return toRoom(row);
}

export async function createRoom(input: CreateRoomInput): Promise<Room> {
  const [existing] = await db
    .select({ id: roomsTable.id })
    .from(roomsTable)
    .where(eq(roomsTable.name, input.name))
    .limit(1);

  if (existing) throw new HTTPException(409, { message: "Room name already exists" });

  const [created] = await db
    .insert(roomsTable)
    .values({
      capacity: input.capacity,
      name: input.name,
      location: input.location ?? null,
    })
    .returning();

  return toRoom(created);
}

export async function getRoomAvailability(
  id: string,
  query: RoomAvailabilityQuery,
): Promise<RoomAvailabilityResponse> {
  await getRoomById(id);

  const from = new Date(query.from);
  const to = new Date(query.to);

  const rows = await db
    .select({
      id: bookingsTable.id,
      startTime: bookingsTable.startTime,
      endTime: bookingsTable.endTime,
    })
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.roomId, id),
        ne(bookingsTable.status, "cancelled"),
        lt(bookingsTable.startTime, to),
        gt(bookingsTable.endTime, from),
      ),
    )
    .orderBy(asc(bookingsTable.startTime));

  const conflicts = rows.map((r) => ({
    id: r.id,
    startTime: r.startTime.toISOString(),
    endTime: r.endTime.toISOString(),
  }));

  return {
    roomId: id,
    available: conflicts.length === 0,
    conflicts,
  };
}
