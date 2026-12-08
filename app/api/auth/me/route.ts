import { NextResponse } from "next/server";
import { getSession, getActiveDivisionId } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function GET() {
  const s = await getSession();

  // Division in view: the session's, or the default division for anonymous visitors.
  const divisionId = s?.divisionId ?? (await getActiveDivisionId());
  const [div] = await sql`SELECT name FROM divisions WHERE id = ${divisionId} LIMIT 1`;
  const divisionName = div?.name ?? null;

  return NextResponse.json({
    authenticated: !!s,
    username: s?.username ?? null,
    role: s?.role ?? null,
    divisionId,
    divisionName,
  });
}
