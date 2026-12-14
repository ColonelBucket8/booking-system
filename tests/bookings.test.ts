import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, describe, it } from "node:test";
import { inArray } from "drizzle-orm";
import app from "../src/app.js";
import { db, pool } from "../src/db/index.js";
import { bookingsTable } from "../src/db/schema.js";

describe("bookings API", () => {
  const testRoomId = `test-room-${crypto.randomUUID()}`;
  const createdIds: string[] = [];
  let token = "";
  let bookingId = "";

  before(async () => {
    const res = await app.request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", password: "secret" }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { token: string };
    assert.ok(body.token);
    token = body.token;
  });

  after(async () => {
    if (createdIds.length > 0) {
      await db.delete(bookingsTable).where(inArray(bookingsTable.id, createdIds));
    }
    await pool.end();
  });

  it("GET /health/db returns 200 connected", async () => {
    const res = await app.request("/health/db");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { ok: boolean; db: string };
    assert.deepEqual(body, { ok: true, db: "connected" });
  });

  it("GET /bookings without token returns 401", async () => {
    const res = await app.request("/bookings");
    assert.equal(res.status, 401);
  });

  it("POST /bookings creates a booking (201)", async () => {
    const res = await app.request("/bookings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        roomId: testRoomId,
        startTime: "2026-12-20T10:00:00Z",
        endTime: "2026-12-20T11:00:00Z",
        notes: "Standup",
      }),
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as { id: string; roomId: string; status: string };
    assert.ok(body.id);
    assert.equal(body.roomId, testRoomId);
    assert.equal(body.status, "pending");
    bookingId = body.id;
    createdIds.push(body.id);
  });

  it("POST /bookings rejects overlapping slot (409)", async () => {
    const res = await app.request("/bookings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        roomId: testRoomId,
        startTime: "2026-12-20T10:30:00Z",
        endTime: "2026-12-20T11:30:00Z",
      }),
    });
    assert.equal(res.status, 409);
  });

  it("GET /bookings lists created booking", async () => {
    const res = await app.request(`/bookings?roomId=${encodeURIComponent(testRoomId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { items: Array<{ id: string }>; total: number };
    assert.equal(body.total, 1);
    assert.equal(body.items[0]?.id, bookingId);
  });

  it("GET /bookings/:id returns booking (200)", async () => {
    const res = await app.request(`/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { id: string; roomId: string };
    assert.equal(body.id, bookingId);
    assert.equal(body.roomId, testRoomId);
  });

  it("GET /bookings/:id rejects non-UUID (400)", async () => {
    const res = await app.request("/bookings/not-a-uuid", {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 400);
  });

  it("DELETE /bookings/:id deletes booking (204) and subsequent GET returns 404", async () => {
    const delRes = await app.request(`/bookings/${bookingId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delRes.status, 204);

    const getRes = await app.request(`/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(getRes.status, 404);
  });
});
