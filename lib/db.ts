import { neon } from "@neondatabase/serverless";

// Neon Postgres over HTTP. Server-only: DATABASE_URL carries the DB password.
export const sql = neon(process.env.DATABASE_URL!);
