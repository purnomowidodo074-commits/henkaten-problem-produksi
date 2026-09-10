import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { insforge } from "@/lib/insforge";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ authenticated: false });

  let divisionName: string | null = null;
  if (s.divisionId != null) {
    const { data } = await insforge.database
      .from("divisions")
      .select("name")
      .eq("id", s.divisionId)
      .limit(1);
    divisionName = data?.[0]?.name ?? null;
  }

  return NextResponse.json({
    authenticated: true,
    username: s.username,
    role: s.role,
    divisionId: s.divisionId,
    divisionName,
  });
}
