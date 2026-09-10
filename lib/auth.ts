import { createHmac, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { insforge } from "@/lib/insforge";

export type Role = "operator" | "admin" | "developer";

export interface Session {
  uid: number; // 0 for the env-var developer
  username: string;
  role: Role;
  divisionId: number | null; // null for developer
  exp: number; // unix seconds
}

const COOKIE_NAME = "sesi";
const MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    throw new Error("SESSION_SECRET tidak di-set (min 16 karakter)");
  }
  return s;
}

// ── password hashing (scrypt) ────────────────────────────────────────────────

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// ── signed token ─────────────────────────────────────────────────────────────

function b64url(buf: Buffer): string {
  return buf.toString("base64url");
}

function sign(payload: string): string {
  return b64url(createHmac("sha256", secret()).update(payload).digest());
}

export function createToken(session: Omit<Session, "exp">): string {
  const full: Session = { ...session, exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC };
  const payload = b64url(Buffer.from(JSON.stringify(full)));
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string | undefined): Session | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload), "base64url");
  const given = Buffer.from(sig, "base64url");
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (typeof session.exp !== "number" || session.exp * 1000 < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

// ── cookie helpers ───────────────────────────────────────────────────────────

export const cookieName = COOKIE_NAME;

export function cookieOptions(maxAge = MAX_AGE_SEC) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE_NAME)?.value);
}

/** Session must exist and (if roles given) match one of them. Returns null on failure. */
export async function requireRole(...roles: Role[]): Promise<Session | null> {
  const session = await getSession();
  if (!session) return null;
  if (roles.length > 0 && !roles.includes(session.role)) return null;
  return session;
}

// ── active division ──────────────────────────────────────────────────────────

const getDefaultDivisionId = cache(async (): Promise<number> => {
  const { data } = await insforge.database
    .from("divisions")
    .select("id")
    .eq("isDefault", true)
    .limit(1);
  const id = data?.[0]?.id;
  if (!id) throw new Error("Tidak ada divisi default");
  return id as number;
});

/** Division the current request operates on: the session's, or the default division for anonymous visitors. */
export async function getActiveDivisionId(): Promise<number> {
  const session = await getSession();
  if (session?.divisionId) return session.divisionId;
  return getDefaultDivisionId();
}
