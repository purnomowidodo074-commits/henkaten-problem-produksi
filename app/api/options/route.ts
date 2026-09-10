import { NextRequest, NextResponse } from "next/server";
import { insforge } from "@/lib/insforge";
import { getActiveDivisionId, requireRole } from "@/lib/auth";

export async function GET() {
  const divisionId = await getActiveDivisionId();
  const { data, error } = await insforge.database
    .from("settings_options")
    .select("*")
    .eq("divisionId", divisionId)
    .order("id", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = data ?? [];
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

  const { data: existing } = await insforge.database
    .from("settings_options")
    .select("id")
    .eq("divisionId", divisionId)
    .eq("type", type)
    .eq("value", trimmed);
  if (existing && existing.length > 0) {
    return NextResponse.json({ error: "Nilai sudah ada" }, { status: 409 });
  }

  const { data, error } = await insforge.database
    .from("settings_options")
    .insert([{ divisionId, type, value: trimmed }]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data?.[0] ?? data, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await requireRole("admin");
  if (!session || session.divisionId == null) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }

  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  const { error } = await insforge.database
    .from("settings_options")
    .delete()
    .eq("id", Number(id))
    .eq("divisionId", session.divisionId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
