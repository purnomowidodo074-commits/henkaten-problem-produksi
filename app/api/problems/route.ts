import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getActiveDivisionId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const line = searchParams.get("line");
  const jenisProblem = searchParams.get("jenisProblem");
  const month = searchParams.get("month"); // format: YYYY-MM
  const status = searchParams.get("status");
  const picPerbaikan = searchParams.get("picPerbaikan");

  const divisionId = await getActiveDivisionId();

  // Column names are fixed literals below; only values go through params.
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (col: string, value: unknown, op = "=") => {
    params.push(value);
    where.push(`"${col}" ${op} $${params.length}`);
  };

  add("divisionId", divisionId);
  if (line) add("line", line);
  if (jenisProblem) add("jenisProblem", jenisProblem);
  if (status) add("status", status);
  if (picPerbaikan) add("picPerbaikan", picPerbaikan);
  if (month) {
    const [year, m] = month.split("-").map(Number);
    add("date", new Date(year, m - 1, 1).toISOString(), ">=");
    add("date", new Date(year, m, 1).toISOString(), "<");
  }

  const data = await sql.query(
    `SELECT * FROM problems WHERE ${where.join(" AND ")} ORDER BY "createdAt" DESC`,
    params,
  );

  const mapped = data.map((row) => ({
    ...row,
    rencanaPerbaikan: row.rencanaperbaikan ?? "",
  }));

  return NextResponse.json(mapped);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { date, line, jenisProblem, problem, namaMesin, penemuProblem, picPerbaikan, picName } = body;

  if (!line || !jenisProblem || !problem || !namaMesin || !penemuProblem) {
    return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 });
  }

  const divisionId = await getActiveDivisionId();
  const when = date ? new Date(date).toISOString() : new Date().toISOString();

  const [row] = await sql`
    INSERT INTO problems
      ("divisionId", date, line, "jenisProblem", problem, "namaMesin", "penemuProblem", "picPerbaikan", "picName")
    VALUES
      (${divisionId}, ${when}, ${line}, ${jenisProblem}, ${problem}, ${namaMesin}, ${penemuProblem},
       ${picPerbaikan ?? ""}, ${picName ?? ""})
    RETURNING *`;

  return NextResponse.json(row, { status: 201 });
}
