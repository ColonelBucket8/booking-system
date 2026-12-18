import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, describe, it } from "node:test";
import { eq, inArray } from "drizzle-orm";
import app from "../src/app.js";
import { db, pool } from "../src/db/index.js";
import { bookingsTable, usersTable } from "../src/db/schema.js";

describe("bookings API", () => {
  const testRoomId = `test-room-${crypto.randomUUID()}`;
  const testEmail = `test-${crypto.randomUUID()}@example.com`;
  const testPassword = "password123";
  const createdIds: string[] = [];
  let testUserId = "";
  let token = "";
  let bookingId = "";

  before(async () => {
    const res = await app.request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, password: testPassword, name: "Test User" }),
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as { token: string; user: { id: string; email: string } };
    assert.ok(body.token);
    assert.equal(body.user.email, testEmail.toLowerCase());
    token = body.token;
    testUserId = body.user.id;
  });

  after(async () => {
    if (createdIds.length > 0) {
      await db.delete(bookingsTable).where(inArray(bookingsTable.id, createdIds));
    }
    if (testUserId) {
      await db.delete(usersTable).where(eq(usersTable.id, testUserId));
    }
    await pool.end();
  });

  it("POST /auth/register rejects weak password (400) and duplicate email (409)", async () => {
    const weakRes = await app.request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "short@example.com", password: "123", name: "Short" }),
    });
    assert.equal(weakRes.status, 400);

    const dupRes = await app.request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, password: testPassword, name: "Dup" }),
    });
    assert.equal(dupRes.status, 409);
  });

  it("POST /auth/login succeeds (200) and rejects wrong password (401)", async () => {
    const okRes = await app.request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as { token: string; user: { id: string } };
    assert.ok(okBody.token);
    assert.equal(okBody.user.id, testUserId);

    const badRes = await app.request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, password: "wrong-password" }),
    });
    assert.equal(badRes.status, 401);
  });

  it("GET /health returns 200 with security and CORS headers", async () => {
    const res = await app.request("/health", {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("access-control-allow-origin"));
  });

  it("POST /bookings rejects payload over 100 KB (413)", async () => {
    const oversized = JSON.stringify({ notes: "a".repeat(101 * 1024) });
    const res = await app.request("/bookings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: oversized,
    });
    assert.equal(res.status, 413);
    assert.deepEqual(await res.json(), { error: "Payload too large" });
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
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, "no authorization included in request");
    assert.ok(res.headers.get("www-authenticate"));
  });

  it("GET /unknown-route returns 404 JSON", async () => {
    const res = await app.request("/unknown-route");
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error: string };
    assert.deepEqual(body, { error: "Not found" });
  });

  it("POST /bookings with malformed JSON returns 400 JSON", async () => {
    const res = await app.request("/bookings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: "{bad",
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string };
    assert.deepEqual(body, { error: "Malformed JSON in request body" });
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

  it("PATCH /bookings/:id updates status and clears notes (200)", async () => {
    const res = await app.request(`/bookings/${bookingId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "confirmed", notes: null }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string; notes: string | null };
    assert.equal(body.status, "confirmed");
    assert.equal(body.notes, null);
  });

  it("PATCH /bookings/:id reschedules without self-conflict (200)", async () => {
    const res = await app.request(`/bookings/${bookingId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startTime: "2026-12-20T10:30:00Z",
        endTime: "2026-12-20T11:30:00Z",
      }),
    });
    assert.equal(res.status, 200);
  });

  it("PATCH /bookings/:id rejects empty body and invalid time range (400)", async () => {
    const emptyRes = await app.request(`/bookings/${bookingId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(emptyRes.status, 400);

    const badTimeRes = await app.request(`/bookings/${bookingId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ endTime: "2026-12-20T09:00:00Z" }),
    });
    assert.equal(badTimeRes.status, 400);
  });

  it("PATCH /bookings/:id rejects overlapping slot (409) and missing id (404)", async () => {
    const otherRes = await app.request("/bookings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        roomId: testRoomId,
        startTime: "2026-12-20T14:00:00Z",
        endTime: "2026-12-20T15:00:00Z",
      }),
    });
    assert.equal(otherRes.status, 201);
    const other = (await otherRes.json()) as { id: string };
    createdIds.push(other.id);

    const conflictRes = await app.request(`/bookings/${bookingId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startTime: "2026-12-20T14:30:00Z",
        endTime: "2026-12-20T15:30:00Z",
      }),
    });
    assert.equal(conflictRes.status, 409);

    const missingRes = await app.request(`/bookings/${crypto.randomUUID()}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "cancelled" }),
    });
    assert.equal(missingRes.status, 404);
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
