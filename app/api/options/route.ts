import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getActiveDivisionId, requireRole } from "@/lib/auth";

export async function GET() {
  const divisionId = await getActiveDivisionId();
  const rows = await sql`
    SELECT * FROM settings_options WHERE "divisionId" = ${divisionId} ORDER BY id ASC`;

  const lines = rows.filter((r) => r.type === "line").map((r) => ({ id: r.id, value: r.value }));
  const pics = rows.filter((r) => r.type === "pic").map((r) => ({ id: r.id, value: r.value }));

  return NextResponse.json({ lines, pics });
}

export async function POST(req: NextRequest) {
  const session = await requireRole("admin");
  if (!session || session.divisionId == null) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const divisionId = session.divisionId;

  const { type, value } = await req.json().catch(() => ({}));
  if (type !== "line" && type !== "pic") {
    return NextResponse.json({ error: "Tipe tidak valid" }, { status: 400 });
  }
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) return NextResponse.json({ error: "Nilai tidak boleh kosong" }, { status: 400 });

  const existing = await sql`
    SELECT id FROM settings_options
    WHERE "divisionId" = ${divisionId} AND type = ${type} AND value = ${trimmed}`;
  if (existing.length > 0) {
    return NextResponse.json({ error: "Nilai sudah ada" }, { status: 409 });
  }

  const [row] = await sql`
    INSERT INTO settings_options ("divisionId", type, value)
    VALUES (${divisionId}, ${type}, ${trimmed})
    RETURNING *`;

  return NextResponse.json(row, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await requireRole("admin");
  if (!session || session.divisionId == null) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }

  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  await sql`
    DELETE FROM settings_options WHERE id = ${Number(id)} AND "divisionId" = ${session.divisionId}`;

  return NextResponse.json({ ok: true });
}
