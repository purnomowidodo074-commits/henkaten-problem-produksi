import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { verifyPassword, createToken, cookieName, cookieOptions, type Role } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json().catch(() => ({}));
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return NextResponse.json({ error: "Username & password wajib" }, { status: 400 });
  }

  let session: { uid: number; username: string; role: Role; divisionId: number | null } | null = null;

  // Developer login via env var.
  if (
    process.env.DEVELOPER_USERNAME &&
    username === process.env.DEVELOPER_USERNAME &&
    password === process.env.DEVELOPER_PASSWORD
  ) {
    session = { uid: 0, username, role: "developer", divisionId: null };
  } else {
    const [user] = await sql`SELECT * FROM app_users WHERE username = ${username} LIMIT 1`;
    if (user && verifyPassword(password, user.passwordHash)) {
      session = { uid: user.id, username: user.username, role: user.role, divisionId: user.divisionId };
    }
  }

  if (!session) {
    return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
  }

  const res = NextResponse.json({ role: session.role });
  res.cookies.set(cookieName, createToken(session), cookieOptions());
  return res;
}
