import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "./db";
import { authSecret } from "./secret";
import { User } from "@/models/User";

export const SESSION_COOKIE = "mhs_session";

export type Session = { userId: string; name: string };

export async function createSession(session: Session) {
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(authSecret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function verifyToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret());
    return { userId: String(payload.userId), name: String(payload.name) };
  } catch {
    return null;
  }
}

export async function getSession() {
  return verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Untuk server component/page: redirect ke login jika belum masuk. */
export const requireUser = cache(async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();
  const user = await User.findById(session.userId).lean();
  if (!user) redirect("/login");
  return user;
});

/** Untuk route handler: kembalikan session atau null (handler yang membalas 401). */
export async function apiSession() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  return session;
}
