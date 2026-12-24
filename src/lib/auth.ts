import { createHash, scryptSync, timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { SignJWT, jwtVerify } from "jose";

const COOKIE = "hm_admin";
const DAYS = 7;

const secret = () => {
  const s = process.env.SESSION_SECRET || "";
  return s.length >= 32 ? new TextEncoder().encode(s) : null;
};
export const authReady = () => Boolean(secret() && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH);

/** শুধু আমাদের frontend-ই এই API ডাকতে পারে */
export function validApiKey(given: string | undefined): boolean {
  const want = process.env.API_KEY || "";
  if (want.length < 32 || !given) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(want), h(given));
}

export function checkLogin(email: string, password: string): boolean {
  const [salt, hash] = (process.env.ADMIN_PASSWORD_HASH || "").split(":");
  if (!salt || !hash) return false;
  const want = Buffer.from(hash, "hex");
  const got = scryptSync(password, salt, 64);
  const passOk = want.length === got.length && timingSafeEqual(want, got);
  return passOk && email.trim().toLowerCase() === (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

export async function startSession(c: Context) {
  const token = await new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${DAYS}d`).sign(secret()!);
  setCookie(c, COOKIE, token, { httpOnly: true, sameSite: "Lax", secure: (process.env.SITE_URL || "").startsWith("https"), path: "/", maxAge: DAYS * 86400 });
}
export const endSession = (c: Context) => { deleteCookie(c, COOKIE, { path: "/" }); };

export async function isAdmin(c: Context): Promise<boolean> {
  const key = secret(), token = getCookie(c, COOKIE);
  if (!key || !token) return false;
  try { return (await jwtVerify(token, key, { algorithms: ["HS256"] })).payload.role === "admin"; } catch { return false; }
}
