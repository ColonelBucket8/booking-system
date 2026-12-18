import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import { authResponseSchema, loginSchema, registerSchema } from "../schemas/auth.js";
import { loginUser, registerUser } from "../services/auth.js";

export const auth = new Hono();

auth.post(
  "/register",
  defineHandler({ json: registerSchema, response: authResponseSchema })(async (c, { json }) => {
    c.status(201);
    return registerUser(json);
  }),
);

auth.post(
  "/login",
  defineHandler({ json: loginSchema, response: authResponseSchema })((_c, { json }) => {
    return loginUser(json);
  }),
);
