import type { Db } from "../../src/db/db";

/**
 * Every table's rows as sorted JSON, on a handle that sees past RLS.
 * audit_events.id is a database default (gen_random_uuid), the one
 * value the app does not choose, so it is left out.
 */
export async function dumpTables(admin: Db): Promise<string> {
  const tables = (await admin.query<{ t: string }>(
    `SELECT table_name AS t FROM information_schema.tables
     WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'
       AND table_name <> 'schema_migrations' ORDER BY table_name`))
    .map((r) => r.t);
  const out: string[] = [];
  for (const t of tables) {
    const rows = await admin.query<{ j: string }>(
      `SELECT to_jsonb(x)::text AS j FROM "${t}" x`);
    const clean = rows.map((r) => {
      const o = JSON.parse(r.j) as Record<string, unknown>;
      if (t === "audit_events") delete o.id;
      return JSON.stringify(o);
    }).sort();
    out.push(`## ${t} (${clean.length})`, ...clean);
  }
  return out.join("\n");
}
