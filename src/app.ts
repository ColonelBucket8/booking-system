import { Hono } from "hono";
import { jwt } from "hono/jwt";
import { logger } from "hono/logger";
import { timing } from "./middleware/timing.js";
import { auth } from "./routes/auth.js";
import { bookings } from "./routes/bookings.js";
import { db } from "./db/index.js";
import { sql } from "drizzle-orm";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { env } from "./env.js";
import { secureHeaders } from "hono/secure-headers";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { rooms } from "./routes/rooms.js";
import { docsHtml, openApiSpec } from "./openapi.js";

const JWT_SECRET = env.JWT_SECRET;

const app = new Hono();

app.use("*", logger());
app.use("*", timing);
app.use("*", secureHeaders());
app.use(
  "*",
  cors({
    origin: env.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(
  "*",
  bodyLimit({
    maxSize: 100 * 1024,
    onError: (c) => c.json({ error: "Payload too large" }, 413),
  }),
);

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
app.get("/health", (c) => c.json({ ok: true }));
app.get("/openapi.json", (c) => c.json(openApiSpec));
app.get("/docs", (c) => c.html(docsHtml));
app.use("/bookings/*", jwt({ secret: JWT_SECRET, alg: "HS256" }));
app.route("/bookings", bookings);
app.use("/rooms/*", jwt({ secret: JWT_SECRET, alg: "HS256" }));
app.route("/rooms", rooms);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
