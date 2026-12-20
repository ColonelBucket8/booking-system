import { pgEnum, pgTable, uuid, text, timestamp, index, integer } from "drizzle-orm/pg-core";
import { BOOKING_STATUSES } from "../schemas/bookings.js";

export const bookingStatusEnum = pgEnum("booking_status", BOOKING_STATUSES);

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const roomsTable = pgTable("rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  capacity: integer("capacity").notNull(),
  location: text("location"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookingsTable = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    roomId: uuid("room_id")
      .notNull()
      .references(() => roomsTable.id, { onDelete: "restrict" }),
    status: bookingStatusEnum("status").notNull().default("pending"),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("bookings_room_time_idx").on(t.roomId, t.startTime, t.endTime),
    index("bookings_user_idx").on(t.userId),
  ],
);

export type BookingRow = typeof bookingsTable.$inferSelect;
export type NewBookingRow = typeof bookingsTable.$inferInsert;
export type UserRow = typeof usersTable.$inferSelect;
export type NewUserRow = typeof usersTable.$inferInsert;
export type RoomRow = typeof roomsTable.$inferSelect;
export type NewRoomRow = typeof roomsTable.$inferInsert;
