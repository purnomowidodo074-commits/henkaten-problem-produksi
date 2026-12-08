import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/auth";

// PATCH { isDefault: true } — make this the default division.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { id } = await params;
  const { isDefault } = await req.json().catch(() => ({}));
  if (isDefault !== true) {
    return NextResponse.json({ error: "Hanya set isDefault yang didukung" }, { status: 400 });
  }

  // Clear the current default first so the partial-unique index stays satisfied.
  await sql.transaction([
    sql`UPDATE divisions SET "isDefault" = false WHERE "isDefault"`,
    sql`UPDATE divisions SET "isDefault" = true WHERE id = ${Number(id)}`,
  ]);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { id } = await params;
  const divId = Number(id);

  const [div] = await sql`SELECT "isDefault" FROM divisions WHERE id = ${divId} LIMIT 1`;
  if (div?.isDefault) {
    return NextResponse.json({ error: "Tidak bisa menghapus divisi default" }, { status: 400 });
  }

  const probs = await sql`SELECT id FROM problems WHERE "divisionId" = ${divId} LIMIT 1`;
  if (probs.length > 0) {
    return NextResponse.json({ error: "Divisi masih punya data problem" }, { status: 400 });
  }

  // app_users cascade on delete; settings_options must go first (no cascade).
  await sql.transaction([
    sql`DELETE FROM settings_options WHERE "divisionId" = ${divId}`,
    sql`DELETE FROM divisions WHERE id = ${divId}`,
  ]);

  return NextResponse.json({ ok: true });
}
