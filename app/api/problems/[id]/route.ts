import { NextRequest, NextResponse } from "next/server";
import { insforge } from "@/lib/insforge";
import { getActiveDivisionId } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { status, planningPerbaikan, rencanaPerbaikan, keterangan, picPerbaikan, picName } = body;

  const data: Record<string, string> = {};
  if (status !== undefined) data.status = status;
  if (planningPerbaikan !== undefined) data.planningPerbaikan = planningPerbaikan;
  if (rencanaPerbaikan !== undefined) data["rencanaperbaikan"] = rencanaPerbaikan;
  if (keterangan !== undefined) data.keterangan = keterangan;
  if (picPerbaikan !== undefined) data.picPerbaikan = picPerbaikan;
  if (picName !== undefined) data.picName = picName;

  const divisionId = await getActiveDivisionId();

  const { data: updated, error } = await insforge.database
    .from("problems")
    .update(data)
    .eq("id", Number(id))
    .eq("divisionId", divisionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = updated as any[] | null;
  if (Array.isArray(rows) && rows.length === 0) {
    return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json(rows?.[0] ?? rows);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const divisionId = await getActiveDivisionId();

  const { error } = await insforge.database
    .from("problems")
    .delete()
    .eq("id", Number(id))
    .eq("divisionId", divisionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
