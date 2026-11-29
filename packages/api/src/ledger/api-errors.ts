import { ERROR_STATUS, type ErrorCode } from "@payroll/contract";
import { CodedError } from "../coded-error";
import { ApiError } from "../http/errors";

/** A ledger refusal keeps its code (a finance code or MFA_REQUIRED). */
export function asApi(e: unknown): unknown {
  if (e instanceof CodedError && e.code in ERROR_STATUS) {
    return new ApiError(e.code as ErrorCode, e.message.replace(
      /^[A-Z0-9_]+: /, ""));
  }
  return e;
}

export async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw asApi(e);
  }
}
