import { createHash } from "node:crypto";
import { CANON_VERSION, hashInput } from "@payroll/engine/sealing";

/** SHA-256 (hex) of a document's canonical content under a version. */
export function contentHash(value: unknown,
  version: number = CANON_VERSION): string {
  return createHash("sha256").update(hashInput(value, version), "utf8")
    .digest("hex");
}
