import { Hono } from "hono";

export const bookings = new Hono();

bookings.get("/", (c) => c.json({ bookings: [] }));

bookings.get("/:id", (c) => {
  const id = c.req.param("id");
  const status = c.req.query("status");
  return c.json({ id, status });
});

bookings.post("/", async (c) => {
  const body = await c.req.json();
  return c.json({ created: body }, 201);
});

bookings.delete("/:id", (c) => c.body(null, 204));
