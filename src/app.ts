import { Hono } from "hono";
import { bookings } from "./routes/bookings.js";
import { logger } from "hono/logger";
import { timing } from "./middleware/timing.js";
import { requireAuth } from "./middleware/auth.js";

const app = new Hono();

app.use("*", logger());
app.use("*", timing);

app.use("/bookings/*", requireAuth);

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.route("/bookings", bookings);

export default app;
