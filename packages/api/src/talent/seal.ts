import type { ReqCtx } from "../http/context";
import { sealerFor, type Column } from "../people/employees";

/**
 * JSON sealed with the company's data key (Plan 10 Task 1 contract,
 * created first by Plan 12 for corporate tax inputs). AAD is
 * `<companyId>:<table>:<column>:<rowId>`.
 */
export async function sealJson(ctx: ReqCtx, table: string, column: string,
  rowId: string, value: unknown): Promise<string> {
  const sealer = await sealerFor(ctx.tx, ctx.deps, ctx.tenant!.companyId,
    table);
  return sealer.seal(column as Column, rowId, JSON.stringify(value))!;
}

export async function openJson<T>(ctx: ReqCtx, table: string,
  column: string, rowId: string, cipher: string): Promise<T> {
  const sealer = await sealerFor(ctx.tx, ctx.deps, ctx.tenant!.companyId,
    table);
  return JSON.parse(sealer.open(column as Column, rowId, cipher)!) as T;
}
