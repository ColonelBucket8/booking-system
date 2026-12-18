import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { sign } from "hono/jwt";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { env } from "../env.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import type { AuthResponse, LoginInput, RegisterInput } from "../schemas/auth.js";

const TOKEN_TTL_SECONDS = 60 * 60 * 24;

async function issueToken(user: { id: string; email: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return sign(
    {
      sub: user.id,
      email: user.email,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    },
    env.JWT_SECRET,
    "HS256",
  );
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase();
  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existing) {
    throw new HTTPException(409, { message: "Email already registered" });
  }

  const passwordHash = await hashPassword(input.password);
  const [created] = await db
    .insert(usersTable)
    .values({ email, passwordHash, name: input.name })
    .returning({ id: usersTable.id, email: usersTable.email, name: usersTable.name });

  const token = await issueToken(created);
  return { token, user: created };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase();
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);

  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new HTTPException(401, { message: "Invalid email or password" });
  }

  const token = await issueToken(user);
  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  };
}
