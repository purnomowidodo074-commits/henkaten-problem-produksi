import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireRole, hashPassword } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { id } = await params;
  const data = await sql`
    SELECT id, username, role FROM app_users
    WHERE "divisionId" = ${Number(id)} AND role = 'admin'
    ORDER BY username ASC`;
  return NextResponse.json(data);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { id } = await params;
  const { username, password } = await req.json().catch(() => ({}));
  const uname = typeof username === "string" ? username.trim() : "";
  if (!uname) return NextResponse.json({ error: "Username wajib" }, { status: 400 });
  if (typeof password !== "string" || password.length < 6) {
    return NextResponse.json({ error: "Password minimal 6 karakter" }, { status: 400 });
  }

  const existing = await sql`SELECT id FROM app_users WHERE username = ${uname}`;
  if (existing.length > 0) {
    return NextResponse.json({ error: "Username sudah dipakai" }, { status: 409 });
  }

  await sql`
    INSERT INTO app_users (username, "passwordHash", role, "divisionId")
    VALUES (${uname}, ${hashPassword(password)}, 'admin', ${Number(id)})`;

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { id } = await params;
  const { userId } = await req.json().catch(() => ({}));
  if (!userId) return NextResponse.json({ error: "userId wajib" }, { status: 400 });

  await sql`
    DELETE FROM app_users
    WHERE id = ${Number(userId)} AND "divisionId" = ${Number(id)} AND role = 'admin'`;

  return NextResponse.json({ ok: true });
}
