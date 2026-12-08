import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getActiveDivisionId } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { status, planningPerbaikan, rencanaPerbaikan, keterangan, picPerbaikan, picName } = body;

  // Keys are a fixed whitelist of column names; values go through params.
  const data: Record<string, string> = {};
  if (status !== undefined) data.status = status;
  if (planningPerbaikan !== undefined) data.planningPerbaikan = planningPerbaikan;
  if (rencanaPerbaikan !== undefined) data["rencanaperbaikan"] = rencanaPerbaikan;
  if (keterangan !== undefined) data.keterangan = keterangan;
  if (picPerbaikan !== undefined) data.picPerbaikan = picPerbaikan;
  if (picName !== undefined) data.picName = picName;

  const cols = Object.keys(data);
  if (cols.length === 0) {
    return NextResponse.json({ error: "Tidak ada data yang diubah" }, { status: 400 });
  }

  const divisionId = await getActiveDivisionId();
  const sets = cols.map((c, i) => `"${c}" = $${i + 1}`).join(", ");
  const n = cols.length;

  const rows = await sql.query(
    `UPDATE problems SET ${sets} WHERE id = $${n + 1} AND "divisionId" = $${n + 2} RETURNING *`,
    [...Object.values(data), Number(id), divisionId],
  );

  if (rows.length === 0) {
    return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json(rows[0]);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const divisionId = await getActiveDivisionId();

  await sql`DELETE FROM problems WHERE id = ${Number(id)} AND "divisionId" = ${divisionId}`;

  return NextResponse.json({ ok: true });
}
