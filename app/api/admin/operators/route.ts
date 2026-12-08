import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireRole, hashPassword } from "@/lib/auth";

function forbidden() {
  return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
}

export async function GET() {
  const s = await requireRole("admin");
  if (!s || s.divisionId == null) return forbidden();

  const data = await sql`
    SELECT id, username, role FROM app_users
    WHERE "divisionId" = ${s.divisionId} AND role = 'operator'
    ORDER BY username ASC`;

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const s = await requireRole("admin");
  if (!s || s.divisionId == null) return forbidden();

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
    VALUES (${uname}, ${hashPassword(password)}, 'operator', ${s.divisionId})`;

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const s = await requireRole("admin");
  if (!s || s.divisionId == null) return forbidden();

  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  await sql`
    DELETE FROM app_users
    WHERE id = ${Number(id)} AND "divisionId" = ${s.divisionId} AND role = 'operator'`;

  return NextResponse.json({ ok: true });
}
