import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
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
  const data = await sql`SELECT * FROM divisions ORDER BY id ASC`;
  return NextResponse.json(data);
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

  const existing = await sql`SELECT id FROM divisions WHERE slug = ${slug}`;
  if (existing.length > 0) {
    return NextResponse.json({ error: "Divisi dengan nama serupa sudah ada" }, { status: 409 });
  }

  await sql`INSERT INTO divisions (name, slug, "isDefault") VALUES (${trimmed}, ${slug}, false)`;

  return NextResponse.json({ ok: true }, { status: 201 });
}
