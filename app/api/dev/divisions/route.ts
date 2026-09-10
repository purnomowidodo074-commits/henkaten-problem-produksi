import { NextRequest, NextResponse } from "next/server";
import { insforge } from "@/lib/insforge";
import { requireRole } from "@/lib/auth";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { data, error } = await insforge.database
    .from("divisions")
    .select("*")
    .order("id", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  if (!(await requireRole("developer"))) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }
  const { name } = await req.json().catch(() => ({}));
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed) return NextResponse.json({ error: "Nama divisi wajib" }, { status: 400 });

  const slug = slugify(trimmed);
  if (!slug) return NextResponse.json({ error: "Nama divisi tidak valid" }, { status: 400 });

  const { data: existing } = await insforge.database
    .from("divisions")
    .select("id")
    .eq("slug", slug);
  if (existing && existing.length > 0) {
    return NextResponse.json({ error: "Divisi dengan nama serupa sudah ada" }, { status: 409 });
  }

  const { error } = await insforge.database
    .from("divisions")
    .insert([{ name: trimmed, slug, isDefault: false }]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true }, { status: 201 });
}
