import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("Set SESSION_SECRET (32+ characters)");
  return new TextEncoder().encode(s);
}

export async function startSession(userId: number) {
  const token = await new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime("1d").sign(key());
  (await cookies()).set("session", token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 86400,
  });
}

export async function signOut() {
  (await cookies()).delete("session");
  redirect("/");
}

export async function requireUser(): Promise<{ id: number; name: string; email: string; phone: string; role: string }> {
  const token = (await cookies()).get("session")?.value;
  let userId: number | undefined;
  if (token) {
    try { userId = (await jwtVerify(token, key())).payload.userId as number; } catch {}
  }
  if (!userId) redirect("/");
  const { rows } = await db.query("SELECT id, name, email, phone, role FROM users WHERE id=$1", [userId]);
  if (!rows[0]) redirect("/");
  return rows[0];
}
