import { Hono } from "hono";
import { jwt } from "hono/jwt";
import { logger } from "hono/logger";
import { timing } from "./middleware/timing.js";
import { auth } from "./routes/auth.js";
import { bookings } from "./routes/bookings.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

const app = new Hono();

app.use("*", logger());
app.use("*", timing);

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.route("/auth", auth);

app.use("/bookings/*", jwt({ secret: JWT_SECRET, alg: "HS256" }));
app.route("/bookings", bookings);

export default app;
