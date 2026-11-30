import type { Json } from "./config";
import { diffConfig, summarise, type Change } from "./diff";
import { BASE } from "../layers/base";
import type { Lock } from "./merge";
import { canonical, sha256 } from "./sha256";

/**
 * The version history of one client's resolved configuration
 * (PLT-006). Append only: a new version is added at the end, a
 * rollback is a NEW version equal to an older one, and nothing is ever
 * changed or removed.
 *
 * Integrity is a hash chain, nothing more. Each version carries the
 * SHA-256 of its canonical configuration and a chain hash over its own
 * fields and the chain hash before it, so an edited, reordered or
 * removed version is found by `verifyHistory`. There is NO signature
 * here: packs carry an optional ed25519 field, but nothing in the
 * repository verifies it ("signature not checked in the demo"), so a
 * history never claims to be signed. Cutting the newest versions off
 * the end is found only when the caller passes the chain hash it
 * expects the head to have.
 *
 * Pure: the caller supplies `who` and `when` (never a clock) and every
 * function returns new values.
 */

export type VersionKind = "set" | "rollback";

export interface ConfigVersion {
  /** 1, 2, 3 ... with no gap. */
  number: number;
  /** The number before this one; null for the first. */
  parent: number | null;
  kind: VersionKind;
  /** For a rollback, the number whose configuration it restores. */
  restoredFrom: number | null;
  who: string;
  /** Supplied by the caller (an ISO day or time); never read from a clock. */
  when: string;
  reason: string;
  /** SHA-256 (hex) of the canonical configuration. */
  hash: string;
  /** SHA-256 (hex) over this version's fields and the previous chain. */
  chain: string;
  /** The whole resolved configuration at this version. */
  config: Json;
}

export type VersionHistory = readonly ConfigVersion[];

export type Outcome<T> = { ok: true; value: T } |
  { ok: false; problems: string[] };

/** What the history can and cannot promise (shown beside the list). */
export const HISTORY_NOTE = "Each version is linked to the one before " +
  "by a hash, so a changed or missing version is found. The versions " +
  "are not signed.";

/** Keys a rollback may not cross even when no base lock names them:
 * the client's own legal settings (the salary-file route and the
 * rule packs). Changing them again is a new, signed-off change. */
export const LEGAL_KEYS: readonly string[] = ["payroll", "rulePacks"];

const under = (path: string, key: string): boolean => path === key ||
  path.startsWith(`${key}.`) || path.startsWith(`${key}[`);

/** The guarded keys: every base lock plus the legal settings. */
export function guardedKeys(locks: readonly Lock[] = BASE.locks ?? []):
  string[] {
  return [...locks.map((l) => l.path), ...LEGAL_KEYS];
}

const hashOf = (config: Json): string => sha256(canonical(config));

function chainOf(v: Omit<ConfigVersion, "chain">, prev: string): string {
  const { config: _config, ...rest } = v;
  return sha256(canonical({ ...rest, prev }));
}

function make(prev: ConfigVersion | undefined, f: {
  kind: VersionKind; restoredFrom: number | null; who: string;
  when: string; reason: string; config: Json;
}): ConfigVersion {
  const base = {
    number: prev === undefined ? 1 : prev.number + 1,
    parent: prev === undefined ? null : prev.number,
    kind: f.kind, restoredFrom: f.restoredFrom, who: f.who,
    when: f.when, reason: f.reason, hash: hashOf(f.config),
    config: f.config,
  };
  return { ...base, chain: chainOf(base, prev === undefined ? "" :
    prev.chain) };
}

const clean = (x: { who: string; when: string; reason: string }):
  string[] => {
  const out: string[] = [];
  if (x.who.trim() === "") out.push("Say who made the change.");
  if (x.when.trim() === "") out.push("Say when the change was made.");
  if (x.reason.trim() === "") out.push("Give a short reason.");
  return out;
};

/** Check the chain from the first version to the last. `expectedHead`
 * (a chain hash the caller kept elsewhere) also catches a history that
 * was cut short. Returns plain sentences; empty means sound. */
export function verifyHistory(h: VersionHistory, expectedHead?: string):
  string[] {
  const out: string[] = [];
  let prev: ConfigVersion | undefined;
  for (const [i, v] of h.entries()) {
    const at = `Version ${v.number}`;
    if (v.number !== i + 1) out.push(`${at} is out of order or missing ` +
      `(expected ${i + 1}).`);
    if (v.parent !== (prev === undefined ? null : prev.number)) {
      out.push(`${at} names the wrong parent.`);
    }
    if (hashOf(v.config) !== v.hash) {
      out.push(`${at}: the configuration does not match its hash.`);
    }
    const { chain: _chain, ...rest } = v;
    if (chainOf(rest, prev === undefined ? "" : prev.chain) !== v.chain) {
      out.push(`${at}: the link to the version before is broken.`);
    }
    if (v.kind === "rollback") {
      const from = v.restoredFrom === null ? undefined
        : h.find((x) => x.number === v.restoredFrom);
      if (from === undefined || from.hash !== v.hash) {
        out.push(`${at}: it says it restores a version it does not ` +
          "match.");
      }
    }
    prev = v;
  }
  const head = h[h.length - 1];
  if (expectedHead !== undefined && head?.chain !== expectedHead) {
    out.push("The newest version is not the one expected: versions " +
      "may have been removed.");
  }
  return out;
}

/** Start a history with its first version. */
export function startHistory(f: { config: Json; who: string; when: string;
  reason: string }): Outcome<VersionHistory> {
  const bad = clean(f);
  if (bad.length > 0) return { ok: false, problems: bad };
  return { ok: true, value: [make(undefined, { ...f, kind: "set",
    restoredFrom: null })] };
}

/** Add a version with a new configuration. A change that changes
 * nothing is refused (it would only add noise). */
export function appendVersion(h: VersionHistory, f: {
  config: Json; who: string; when: string; reason: string;
}): Outcome<VersionHistory> {
  const bad = [...clean(f), ...verifyHistory(h)];
  const head = h[h.length - 1];
  if (head === undefined) return { ok: false, problems: [
    "There is no first version yet.", ...bad] };
  if (head.hash === hashOf(f.config)) bad.push("Nothing changed from " +
    `version ${head.number}.`);
  if (bad.length > 0) return { ok: false, problems: bad };
  return { ok: true, value: [...h, make(head, { ...f, kind: "set",
    restoredFrom: null })] };
}

export interface VersionDiff {
  from: number;
  to: number;
  changes: Change[];
  /** The same changes in plain words. */
  sentences: string[];
}

/** What differs between two versions, with plain sentences. */
export function diffVersions(a: ConfigVersion, b: ConfigVersion):
  VersionDiff {
  const changes = diffConfig(a.config, b.config);
  return { from: a.number, to: b.number, changes,
    sentences: summarise(changes) };
}

/** The guarded keys that a run of versions changed: each version after
 * `n` against the one before it. */
export function guardedChangesAfter(h: VersionHistory, n: number,
  keys: readonly string[] = guardedKeys()): { version: number;
  path: string }[] {
  const out: { version: number; path: string }[] = [];
  for (const v of h) {
    if (v.number <= n) continue;
    const before = h.find((x) => x.number === v.number - 1);
    if (before === undefined) continue;
    for (const c of diffConfig(before.config, v.config)) {
      if (keys.some((k) => under(c.path, k))) {
        out.push({ version: v.number, path: c.path });
      }
    }
  }
  return out;
}

/** Roll back to version `n`: append a NEW version whose configuration
 * equals version n's. Refused when the chain is broken, when n is the
 * current version, or when a version after n changed a guarded key
 * (a base lock or a legal setting): those are changed forward, with
 * their own sign-off, never by going back across them. */
export function rollbackTo(h: VersionHistory, n: number, who: string,
  when: string, reason: string, locks?: readonly Lock[]):
  Outcome<VersionHistory> {
  const bad = [...clean({ who, when, reason }), ...verifyHistory(h)];
  const head = h[h.length - 1];
  const target = h.find((v) => v.number === n);
  if (head === undefined || target === undefined) {
    return { ok: false, problems: [...bad, `There is no version ${n}.`] };
  }
  if (target.number === head.number) bad.push(`Version ${n} is already ` +
    "the current version.");
  const keys = guardedKeys(locks);
  for (const g of guardedChangesAfter(h, n, keys)) {
    bad.push(`Version ${g.version} changed ${g.path}, a locked or legal ` +
      "setting. Change it forward instead of going back across it.");
  }
  if (bad.length > 0) return { ok: false, problems: bad };
  return { ok: true, value: [...h, make(head, { kind: "rollback",
    restoredFrom: n, who, when, reason, config: target.config })] };
}
