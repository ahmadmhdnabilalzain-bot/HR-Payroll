import type { Db } from "./db";

/**
 * Does the database answer? One trivial query that reads no table and no
 * tenant data, with a time limit, for the readiness route. It returns a
 * yes or no and never an error text.
 */
export async function pingDb(db: Db, timeoutMs: number): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  try {
    const ask = db.query("select 1 as ok").then(() => true, () => false);
    return await Promise.race([ask, limit]);
  } finally {
    clearTimeout(timer);
  }
}
