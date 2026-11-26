import type { ReqCtx } from "../http/context";
import { CodedError } from "../coded-error";

/**
 * JSON values sealed with the company's data key (Plan 3 keyring).
 * The AAD `<companyId>:<table>:<column>:<rowId>` pins a value to its
 * row, column and company.
 */
async function dek(ctx: ReqCtx): Promise<string> {
  const [row] = await ctx.tx.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1",
    [ctx.tenant!.companyId]);
  if (row === undefined) throw new CodedError("NO_COMPANY", "no company");
  return row.dek_wrapped;
}

const aad = (ctx: ReqCtx, table: string, column: string, rowId: string) =>
  `${ctx.tenant!.companyId}:${table}:${column}:${rowId}`;

export async function sealJson(ctx: ReqCtx, table: string, column: string,
  rowId: string, value: unknown): Promise<string> {
  return ctx.deps.keyring.encrypt(await dek(ctx),
    aad(ctx, table, column, rowId), JSON.stringify(value));
}

export async function openJson<T>(ctx: ReqCtx, table: string,
  column: string, rowId: string, cipher: string): Promise<T> {
  return JSON.parse(ctx.deps.keyring.decrypt(await dek(ctx),
    aad(ctx, table, column, rowId), cipher)) as T;
}

/** A sealer that reads the company key once (many rows). */
export async function sealer(ctx: ReqCtx, table: string, column: string) {
  const key = await dek(ctx);
  return {
    seal: (rowId: string, value: unknown) => ctx.deps.keyring.encrypt(key,
      aad(ctx, table, column, rowId), JSON.stringify(value)),
    open: <T>(rowId: string, cipher: string): T => JSON.parse(
      ctx.deps.keyring.decrypt(key, aad(ctx, table, column, rowId),
        cipher)) as T,
  };
}
