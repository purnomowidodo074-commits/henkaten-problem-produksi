import { NextRequest, NextResponse } from "next/server";
import { insforge } from "@/lib/insforge";
import { requireRole, hashPassword } from "@/lib/auth";

function forbidden() {
  return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
}

export async function GET() {
  const s = await requireRole("admin");
  if (!s || s.divisionId == null) return forbidden();

  const { data, error } = await insforge.database
    .from("app_users")
    .select("id, username, role")
    .eq("divisionId", s.divisionId)
    .eq("role", "operator")
    .order("username", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data ?? []);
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

  const { data: existing } = await insforge.database
    .from("app_users")
    .select("id")
    .eq("username", uname);
  if (existing && existing.length > 0) {
    return NextResponse.json({ error: "Username sudah dipakai" }, { status: 409 });
  }

  const { error } = await insforge.database.from("app_users").insert([
    { username: uname, passwordHash: hashPassword(password), role: "operator", divisionId: s.divisionId },
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const s = await requireRole("admin");
  if (!s || s.divisionId == null) return forbidden();

  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  const { error } = await insforge.database
    .from("app_users")
    .delete()
    .eq("id", Number(id))
    .eq("divisionId", s.divisionId)
    .eq("role", "operator");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
