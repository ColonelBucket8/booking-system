import { Hono } from "hono";
import { jwt } from "hono/jwt";
import { logger } from "hono/logger";
import { timing } from "./middleware/timing.js";
import { auth } from "./routes/auth.js";
import { bookings } from "./routes/bookings.js";
import { db } from "./db/index.js";
import { sql } from "drizzle-orm";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

const app = new Hono();

app.use("*", logger());
app.use("*", timing);

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.route("/auth", auth);
app.get("/health/db", async (c) => {
  try {
    await db.execute(sql`SELECT 1`);
    return c.json({ ok: true, db: "connected" });
  } catch (err) {
    return c.json(
      {
        ok: false,
        db: "disconnected",
        error: err instanceof Error ? err.message : "Unknown error",
      },
      503,
    );
  }
});
app.use("/bookings/*", jwt({ secret: JWT_SECRET, alg: "HS256" }));
app.route("/bookings", bookings);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
