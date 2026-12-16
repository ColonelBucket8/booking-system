import type { ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";

export const notFoundHandler: NotFoundHandler = (c) => {
  return c.json({ error: "Not found" }, 404);
};

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof HTTPException) {
    if (err.res?.headers.get("content-type")?.includes("application/json")) {
      return err.res;
    }

    const headers: Record<string, string> = {};
    const wwwAuth = err.res?.headers.get("www-authenticate");
    if (wwwAuth) headers["WWW-Authenticate"] = wwwAuth;
    return c.json({ error: err.message || "Request failed" }, err.status, headers);
  }

  if (err instanceof SyntaxError) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const pgCode =
    (err as { cause?: { code?: string }; code?: string }).cause?.code ??
    (err as { code?: string }).code;

  if (pgCode === "22P02") return c.json({ error: "Invalid input format" }, 400);
  if (pgCode === "23505") return c.json({ error: "Resource already exists" }, 409);
  if (pgCode === "23503") return c.json({ error: "Referenced resource not found" }, 400);

  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
};
