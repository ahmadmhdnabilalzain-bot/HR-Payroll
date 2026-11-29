/**
 * The event builder. It does NOT remove bad fields from the event the
 * SDK made; it builds a new event and copies only what is on the list
 * below. A field nobody thought of is therefore dropped, not sent.
 *
 * Kept: error type, message (every value replaced), stack frames (file,
 * function, line, column), route pattern, release, environment, the
 * tenant and request-id tags, an opaque user hash, the SDK name and
 * version, the runtime name and version, trace ids, debug ids.
 *
 * Never copied: request (url, query, headers, cookies, body, env),
 * user email, name and address, breadcrumbs, extra, other contexts,
 * source lines around a frame, local variables, modules, server name,
 * fingerprint, attachments, spans.
 */
import { routePattern } from "./route";
import { opaqueUserId } from "./sha256";
import { scrubText } from "./text";

type Obj = Record<string, unknown>;
type TextMask = (s: string) => string;

export interface ScrubOptions {
  /** Extra text maskers that run first (the web passes maskMoney). */
  textMasks?: readonly TextMask[];
  /** The deployment's client tag, set by configuration, not by events. */
  tenant?: string | undefined;
}

const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 200): string | null =>
  typeof v === "string" && v.length <= max ? v : null;
const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const TOKEN = /^[A-Za-z0-9._:-]{1,64}$/u;
const HEX_ID = /^[0-9a-f-]{8,40}$/iu;
const IDENT = /^[A-Za-z_$][\w$.]{0,80}$/u;
const LEVELS = new Set(["fatal", "error", "warning", "info", "debug"]);

/** A file name without its query, fragment or origin's user info. */
function fileName(v: unknown): string | undefined {
  const s = str(v, 500);
  if (s === null) return undefined;
  const cut = s.split(/[?#]/u)[0] ?? "";
  return /^[\w@./\\:~+ -]{1,300}$/u.test(cut) ? cut : undefined;
}

function frame(f: unknown): Obj | null {
  if (!isObj(f)) return null;
  const out: Obj = {};
  const file = fileName(f.filename);
  if (file !== undefined) out.filename = file;
  const abs = fileName(f.abs_path);
  if (abs !== undefined) out.abs_path = abs;
  for (const k of ["function", "module"] as const) {
    const v = str(f[k]);
    if (v !== null && /^[\w$.<>[\]@/ :-]{1,200}$/u.test(v)) out[k] = v;
  }
  for (const k of ["lineno", "colno"] as const) {
    const v = num(f[k]);
    if (v !== undefined) out[k] = v;
  }
  if (typeof f.in_app === "boolean") out.in_app = f.in_app;
  return out;
}

function exceptionValue(v: unknown, masks: readonly TextMask[]): Obj | null {
  if (!isObj(v)) return null;
  const type = str(v.type, 80);
  const out: Obj = { type: type !== null && IDENT.test(type) ? type
    : "Error" };
  if (typeof v.value === "string") out.value = scrubText(v.value, masks);
  if (isObj(v.mechanism)) {
    const m: Obj = {};
    const t = str(v.mechanism.type, 40);
    if (t !== null && TOKEN.test(t)) m.type = t;
    if (typeof v.mechanism.handled === "boolean") {
      m.handled = v.mechanism.handled;
    }
    out.mechanism = m;
  }
  const frames = isObj(v.stacktrace) && Array.isArray(v.stacktrace.frames)
    ? v.stacktrace.frames.slice(-100) : [];
  const kept = frames.map(frame).filter((f): f is Obj => f !== null);
  if (kept.length > 0) out.stacktrace = { frames: kept };
  return out;
}

function tags(src: unknown, tenant: string | undefined): Obj {
  const out: Obj = {};
  if (tenant !== undefined && TOKEN.test(tenant)) out.tenant = tenant;
  if (!isObj(src)) return out;
  const reqId = str(src.request_id, 64);
  if (reqId !== null && HEX_ID.test(reqId)) out.request_id = reqId;
  const routeId = str(src.route_id, 64);
  if (routeId !== null && /^[A-Za-z][A-Za-z0-9]{0,63}$/u.test(routeId)) {
    out.route_id = routeId;
  }
  const rt = str(src.runtime, 16);
  if (rt === "node" || rt === "browser") out.runtime = rt;
  if (typeof src.route === "string") out.route = routePattern(src.route,
    true);
  return out;
}

function contexts(src: unknown): Obj | undefined {
  if (!isObj(src)) return undefined;
  const out: Obj = {};
  if (isObj(src.runtime)) {
    const n = str(src.runtime.name, 40);
    const v = str(src.runtime.version, 40);
    if (n !== null && TOKEN.test(n) && v !== null && TOKEN.test(v)) {
      out.runtime = { name: n, version: v };
    }
  }
  if (isObj(src.trace)) {
    const t: Obj = {};
    for (const k of ["trace_id", "span_id", "parent_span_id"]) {
      const v = str(src.trace[k], 40);
      if (v !== null && HEX_ID.test(v)) t[k] = v;
    }
    out.trace = t;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function debugMeta(src: unknown): Obj | undefined {
  if (!isObj(src) || !Array.isArray(src.images)) return undefined;
  const images = src.images.slice(0, 200).flatMap((i): Obj[] => {
    if (!isObj(i)) return [];
    const id = str(i.debug_id, 64);
    const file = fileName(i.code_file);
    if (id === null || !HEX_ID.test(id) || file === undefined) return [];
    return [{ type: "sourcemap", debug_id: id, code_file: file }];
  });
  return images.length > 0 ? { images } : undefined;
}

/**
 * The event as it may leave the machine. Throws on a shape it cannot
 * read; the caller (`guard`) turns a throw into a dropped event.
 */
export function scrubEvent(event: unknown, opts: ScrubOptions = {}): Obj {
  if (!isObj(event)) throw new TypeError("event is not an object");
  const masks = opts.textMasks ?? [];
  const out: Obj = { platform: str(event.platform, 20) ?? "javascript" };
  for (const k of ["event_id", "release", "environment"] as const) {
    const v = str(event[k], 100);
    if (v !== null && /^[\w.+:@/-]{1,100}$/u.test(v)) out[k] = v;
  }
  const ts = num(event.timestamp);
  if (ts !== undefined) out.timestamp = ts;
  const level = str(event.level, 10);
  out.level = level !== null && LEVELS.has(level) ? level : "error";
  if (typeof event.message === "string") {
    out.message = scrubText(event.message, masks);
  }
  if (isObj(event.exception) && Array.isArray(event.exception.values)) {
    out.exception = { values: event.exception.values.slice(0, 10)
      .map((v) => exceptionValue(v, masks))
      .filter((v): v is Obj => v !== null) };
  }
  if (typeof event.transaction === "string") {
    out.transaction = routePattern(event.transaction);
  }
  const t = tags(event.tags, opts.tenant);
  if (out.transaction !== undefined && t.route === undefined) {
    t.route = out.transaction;
  }
  out.tags = t;
  if (isObj(event.user) && typeof event.user.id === "string" &&
    event.user.id !== "") out.user = { id: opaqueUserId(event.user.id) };
  if (isObj(event.sdk)) {
    const n = str(event.sdk.name, 60);
    const v = str(event.sdk.version, 30);
    if (n !== null && v !== null && TOKEN.test(v)) {
      out.sdk = { name: n, version: v };
    }
  }
  const ctx = contexts(event.contexts);
  if (ctx !== undefined) out.contexts = ctx;
  const dm = debugMeta(event.debug_meta);
  if (dm !== undefined) out.debug_meta = dm;
  return out;
}

/** A transaction event reduced to its route and timing; no spans. */
export function scrubTransaction(event: unknown, opts: ScrubOptions = {}):
  Obj {
  const base = scrubEvent(event, opts);
  if (!isObj(event)) return base;
  base.type = "transaction";
  const start = num(event.start_timestamp);
  if (start !== undefined) base.start_timestamp = start;
  base.spans = [];
  return base;
}

/**
 * Runs a scrubber and fails closed: if it throws, or returns nothing,
 * the event is dropped (null) and `onDrop` hears of it.
 */
export function guard<E>(
  scrub: (event: E) => unknown,
  onDrop?: (reason: string) => void,
): (event: E) => E | null {
  return (event) => {
    try {
      const out = scrub(event);
      if (!isObj(out)) throw new TypeError("scrubber returned no event");
      return out as E;
    } catch (err) {
      onDrop?.(err instanceof Error ? err.name : "unknown");
      return null;
    }
  };
}
