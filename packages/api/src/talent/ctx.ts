import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";

/** Small helpers shared by Plan 10 handlers. */
export type IdCtx<B = unknown, Q = unknown> = ReqCtx<B, Q, { id: string }>;

export const co = (ctx: ReqCtx): string => ctx.tenant!.companyId;
export const nowIso = (ctx: ReqCtx): string =>
  ctx.deps.now().toISOString();
/** "Today" is the Dubai civil date. */
export const today = (ctx: ReqCtx): string => dubaiDate(ctx.deps.now());
export const isPayroll = (ctx: ReqCtx): boolean =>
  ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";
export const myEmployee = (ctx: ReqCtx): string | null =>
  ctx.tenant!.employeeId;

/** The caller's linked employee, else 422 NO_EMPLOYEE_LINK. */
export function selfEmployee(ctx: ReqCtx): string {
  const id = ctx.tenant!.employeeId;
  if (id === null) throw new ApiError("NO_EMPLOYEE_LINK");
  return id;
}

/** The names of the keys a patch body sets, sorted. */
export function changedKeys(body: object): string[] {
  const b = body as Record<string, unknown>;
  return Object.keys(b).filter((k) => b[k] !== undefined).sort();
}

/** One row or 404 NOT_FOUND. */
export function found<T>(row: T | undefined): T {
  if (row === undefined) throw new ApiError("NOT_FOUND");
  return row;
}
