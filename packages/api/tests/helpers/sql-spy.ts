import type { Db } from "../../src/db/db";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/**
 * Records the SQL text of every statement the app runs inside its
 * transactions, from now on. One spy per app: it stays on for that app.
 */
export function captureSql(ctx: Ctx): string[] {
  const db = ctx.deps.db;
  const log: string[] = [];
  const real = db.transaction.bind(db);
  db.transaction = <T>(fn: (tx: Db) => Promise<T>) => real((tx) =>
    fn({
      query: (sql, params) => {
        log.push(sql);
        return tx.query(sql, params);
      },
      exec: (sql) => tx.exec(sql),
      transaction: (f) => tx.transaction(f),
      close: () => tx.close(),
    }));
  return log;
}
