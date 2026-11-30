import { EngineError } from "../errors";

/** Stable codes for the identity area; wording lives in messages.ts. */
export function identityError(code: string,
  detail: Record<string, string> = {}): EngineError {
  return new EngineError(code, code, detail);
}

/** A SCIM refusal: HTTP status 400 and the RFC 7644 scimType. */
export function scimError(code: string, scimType: string,
  detail: Record<string, string> = {}): EngineError {
  return new EngineError(code, code, { ...detail, status: "400",
    scimType });
}
