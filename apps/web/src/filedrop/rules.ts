import {
  MAX_HOST,
  MAX_KEYREF,
  MAX_PATH,
  type Destination,
  type Problem,
} from "./model";
import { fileName } from "./naming";

/**
 * The rules a destination must keep to be used in the demo. Each check
 * is pure: it reads the destination and returns problems, never a claim
 * that any server exists or accepted anything.
 */
const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const HOST = new RegExp(`^(?:${LABEL}\\.)+demo\\.invalid$`);
const PATH = /^\/[A-Za-z0-9/._-]*$/;
const KEY_LABEL = /^[A-Za-z0-9 _-]+$/;

/** A sample run, used only to test that a pattern can be filled. */
const SAMPLE = { report: "sample", date: "2000-01-01", seq: 1, ext: "pdf" };

export function hostOk(host: string): boolean {
  return typeof host === "string" && host.length <= MAX_HOST &&
    HOST.test(host);
}

export function pathOk(path: string): boolean {
  return typeof path === "string" && path.length <= MAX_PATH &&
    PATH.test(path) && !path.includes("..");
}

/**
 * A key label, never a key. Anything longer than 40 characters, anything
 * with a PEM marker or an equals sign, and anything outside plain letters,
 * digits, spaces, hyphens and underscores is refused.
 */
export function keyRefOk(ref: string): boolean {
  if (typeof ref !== "string") return false;
  if (ref.length === 0 || ref.length > MAX_KEYREF) return false;
  if (ref.includes("BEGIN") || ref.includes("=")) return false;
  return KEY_LABEL.test(ref);
}

export function patternOk(pattern: string): boolean {
  return fileName(pattern, SAMPLE).ok;
}

export function validateDestination(d: Destination): Problem[] {
  const problems: Problem[] = [];
  if (!hostOk(d.host)) {
    problems.push({ code: "host-not-demo", field: "host" });
  }
  if (!pathOk(d.path)) {
    problems.push({ code: "path-invalid", field: "path" });
  }
  if (!keyRefOk(d.keyRef)) {
    problems.push({ code: "keyref-invalid", field: "keyRef" });
  }
  if (!patternOk(d.namePattern)) {
    problems.push({ code: "pattern-invalid", field: "namePattern" });
  }
  return problems;
}
