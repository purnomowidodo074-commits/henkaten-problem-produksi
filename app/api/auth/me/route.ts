import { NextResponse } from "next/server";
import { getSession, getActiveDivisionId } from "@/lib/auth";
import { insforge } from "@/lib/insforge";

export async function GET() {
  const s = await getSession();

  // Division in view: the session's, or the default division for anonymous visitors.
  const divisionId = s?.divisionId ?? (await getActiveDivisionId());
  const { data } = await insforge.database
    .from("divisions")
    .select("name")
    .eq("id", divisionId)
    .limit(1);
  const divisionName = data?.[0]?.name ?? null;

  return NextResponse.json({
    authenticated: !!s,
    username: s?.username ?? null,
    role: s?.role ?? null,
    divisionId,
    divisionName,
  });
}
