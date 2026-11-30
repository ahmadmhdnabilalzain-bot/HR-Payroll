import { describe, expect, it } from "vitest";
import {
  appendVersion,
  diffVersions,
  guardedChangesAfter,
  PACKS,
  resolvePack,
  rollbackTo,
  startHistory,
  verifyHistory,
  type Json,
  type VersionHistory,
} from "../src/index";

const r = resolvePack(PACKS["zarqan"]!);
if (!r.ok) throw new Error("zarqan does not resolve");
const base = JSON.parse(JSON.stringify(r.config)) as
  { [k: string]: Json } & { words: { [k: string]: Json };
    security: { [k: string]: Json } };

const edit = (f: (c: typeof base) => void): Json => {
  const c = JSON.parse(JSON.stringify(base)) as typeof base;
  f(c);
  return c;
};
const ok = <T,>(o: { ok: true; value: T } | { ok: false;
  problems: string[] }): T => {
  if (!o.ok) throw new Error(o.problems.join(" | "));
  return o.value;
};
const who = "Amira Test";

function build(): VersionHistory {
  let h = ok(startHistory({ config: base, who, when: "2026-09-01",
    reason: "First setup" }));
  h = ok(appendVersion(h, { who, when: "2026-09-10", reason: "Word",
    config: edit((c) => { c.words["hq"] = "Main office"; }) }));
  h = ok(appendVersion(h, { who, when: "2026-10-01", reason: "Idle",
    config: edit((c) => { c.words["hq"] = "Main office";
      c.security["sessionIdleMinutes"] = 8; }) }));
  h = ok(appendVersion(h, { who, when: "2026-10-20", reason: "Module",
    config: edit((c) => { c.words["hq"] = "Main office";
      c.security["sessionIdleMinutes"] = 8;
      c["modules"] = { docread: { enabled: true, flags: {},
        settings: {} } }; }) }));
  return h;
}

describe("version history", () => {
  it("chains versions with parents, hashes and no signature", () => {
    const h = build();
    expect(h.map((v) => v.number)).toEqual([1, 2, 3, 4]);
    expect(h.map((v) => v.parent)).toEqual([null, 1, 2, 3]);
    expect(h[0]!.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set(h.map((v) => v.chain)).size).toBe(4);
    expect(verifyHistory(h)).toEqual([]);
    expect(Object.keys(h[0]!)).not.toContain("signature");
  });

  it("refuses an empty reason, an unchanged config, a missing who", () => {
    const h = build();
    const o = appendVersion(h, { config: h[3]!.config, who: "",
      when: "", reason: " " });
    expect(o.ok).toBe(false);
    if (!o.ok) {
      expect(o.problems).toContain("Give a short reason.");
      expect(o.problems.join(" ")).toContain("Nothing changed");
    }
  });

  it("diffs two versions in plain words", () => {
    const h = build();
    const d = diffVersions(h[0]!, h[3]!);
    expect(d.sentences).toContain(
      'words.hq: "Head office" to "Main office".');
    expect(d.sentences.join(" ")).toContain("Module docread");
    expect(diffVersions(h[1]!, h[1]!).changes).toEqual([]);
  });

  it("rolls back by appending a new version, never rewriting", () => {
    const h = build();
    const o = rollbackTo(h, 3, who, "2026-11-01", "Module was too early");
    const next = ok(o);
    expect(next).toHaveLength(5);
    expect(next.slice(0, 4)).toEqual([...h]);
    const v5 = next[4]!;
    expect(v5.kind).toBe("rollback");
    expect(v5.restoredFrom).toBe(3);
    expect(v5.parent).toBe(4);
    expect(v5.hash).toBe(h[2]!.hash);
    expect(v5.config).toEqual(h[2]!.config);
    expect(verifyHistory(next)).toEqual([]);
  });

  it("refuses a rollback across a locked key and to the head", () => {
    const h = build();
    const o = rollbackTo(h, 2, who, "2026-11-01", "Undo");
    expect(o.ok).toBe(false);
    if (!o.ok) {
      expect(o.problems.join(" ")).toContain(
        "Version 3 changed security.sessionIdleMinutes");
    }
    expect(guardedChangesAfter(h, 3)).toEqual([]);
    const same = rollbackTo(h, 4, who, "2026-11-01", "Undo");
    expect(same.ok).toBe(false);
    expect(rollbackTo(h, 9, who, "2026-11-01", "x").ok).toBe(false);
  });

  it("guards the legal settings even without a base lock", () => {
    let h = ok(startHistory({ config: base, who, when: "d", reason: "r" }));
    h = ok(appendVersion(h, { who, when: "d2", reason: "route",
      config: edit((c) => { (c["payroll"] as { [k: string]: Json })["wps"]
        = "required"; }) }));
    h = ok(appendVersion(h, { who, when: "d3", reason: "word",
      config: edit((c) => { (c["payroll"] as { [k: string]: Json })["wps"]
        = "required"; c.words["hq"] = "X"; }) }));
    expect(rollbackTo(h, 1, who, "d4", "back").ok).toBe(false);
    expect(rollbackTo(h, 2, who, "d4", "back").ok).toBe(true);
  });

  it("finds a changed config, a changed field, a removed version", () => {
    const h = build();
    const cfg = h.map((v, i) => i === 1 ? { ...v, config:
      edit((c) => { c.words["hq"] = "Elsewhere"; }) } : v);
    expect(verifyHistory(cfg).join(" ")).toContain("Version 2: the " +
      "configuration does not match its hash");
    const who2 = h.map((v, i) => i === 2 ? { ...v, who: "Someone else" }
      : v);
    expect(verifyHistory(who2).join(" ")).toContain("Version 3: the " +
      "link to the version before is broken");
    const gap = h.filter((v) => v.number !== 2);
    expect(verifyHistory(gap).length).toBeGreaterThan(0);
    const cut = h.slice(0, 3);
    expect(verifyHistory(cut)).toEqual([]);
    expect(verifyHistory(cut, h[3]!.chain)).toHaveLength(1);
    // Tampered history refuses new versions and rollbacks.
    expect(appendVersion(cfg, { config: base, who, when: "d",
      reason: "r" }).ok).toBe(false);
    expect(rollbackTo(cfg, 1, who, "d", "r").ok).toBe(false);
  });

  it("is deterministic: same inputs, same hashes", () => {
    const a = build();
    const b = build();
    expect(a.map((v) => v.chain)).toEqual(b.map((v) => v.chain));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
