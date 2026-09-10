import { NextRequest, NextResponse } from "next/server";
import { insforge } from "@/lib/insforge";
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
  await insforge.database.from("divisions").update({ isDefault: false }).eq("isDefault", true);
  const { error } = await insforge.database
    .from("divisions")
    .update({ isDefault: true })
    .eq("id", Number(id));
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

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

  const { data: rows } = await insforge.database
    .from("divisions")
    .select("isDefault")
    .eq("id", divId)
    .limit(1);
  if (rows && rows[0]?.isDefault) {
    return NextResponse.json({ error: "Tidak bisa menghapus divisi default" }, { status: 400 });
  }

  const { data: probs } = await insforge.database
    .from("problems")
    .select("id")
    .eq("divisionId", divId)
    .limit(1);
  if (probs && probs.length > 0) {
    return NextResponse.json({ error: "Divisi masih punya data problem" }, { status: 400 });
  }

  // app_users cascade on delete; settings_options must go first (no cascade).
  await insforge.database.from("settings_options").delete().eq("divisionId", divId);
  const { error } = await insforge.database.from("divisions").delete().eq("id", divId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
