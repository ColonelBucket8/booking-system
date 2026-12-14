import { and, count, desc, eq, gt, gte, lt, lte, ne } from "drizzle-orm";
import type { Booking, CreateBookingInput, ListBookingsQuery } from "../schemas/bookings.js";
import { bookingsTable, type BookingRow } from "../db/schema.js";
import { db } from "../db/index.js";
import { HTTPException } from "hono/http-exception";

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.userId,
    roomId: row.roomId,
    status: row.status,
    startTime: row.startTime.toISOString(),
    endTime: row.endTime.toISOString(),
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listBookings(userId: string, query: ListBookingsQuery) {
  const conditions = [eq(bookingsTable.userId, userId)];

  if (query.status) conditions.push(eq(bookingsTable.status, query.status));
  if (query.roomId) conditions.push(eq(bookingsTable.roomId, query.roomId));
  if (query.from) conditions.push(gte(bookingsTable.startTime, new Date(query.from)));
  if (query.to) conditions.push(lte(bookingsTable.endTime, new Date(query.to)));

  const where = and(...conditions);
  const offset = (query.page - 1) * query.limit;

  const [rows, [totalRow]] = await Promise.all([
    db
      .select()
      .from(bookingsTable)
      .where(where)
      .orderBy(desc(bookingsTable.createdAt))
      .limit(query.limit)
      .offset(offset),
    db.select({ total: count() }).from(bookingsTable).where(where),
  ]);

  return {
    items: rows.map(toBooking),
    page: query.page,
    limit: query.limit,
    total: totalRow?.total ?? 0,
  };
}

export async function getBookingById(userId: string, id: string): Promise<Booking> {
  const [row] = await db
    .select()
    .from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.userId, userId)))
    .limit(1);

  if (!row) {
    throw new HTTPException(404, { message: "Booking not found" });
  }

  return toBooking(row);
}

export async function createBooking(userId: string, input: CreateBookingInput): Promise<Booking> {
  const startTime = new Date(input.startTime);
  const endTime = new Date(input.endTime);

  const [conflict] = await db
    .select({ id: bookingsTable.id })
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.roomId, input.roomId),
        ne(bookingsTable.status, "cancelled"),
        lt(bookingsTable.startTime, endTime),
        gt(bookingsTable.endTime, startTime),
      ),
    )
    .limit(1);

  if (conflict) {
    throw new HTTPException(409, { message: "Room already booked for this time slot" });
  }

  const [created] = await db
    .insert(bookingsTable)
    .values({
      userId,
      roomId: input.roomId,
      startTime,
      endTime,
      notes: input.notes ?? null,
    })
    .returning();

  return toBooking(created);
}

export async function deleteBooking(userId: string, id: string): Promise<void> {
  const [deleted] = await db
    .delete(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.userId, userId)))
    .returning({ id: bookingsTable.id });

  if (!deleted) {
    throw new HTTPException(404, { message: "Booking not found" });
  }
}
