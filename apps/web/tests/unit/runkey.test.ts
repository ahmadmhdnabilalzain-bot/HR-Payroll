import { describe, expect, it } from "vitest";
import {
  nextKey,
  reduceRunKey,
  RUNKEY_INITIAL,
  requestBody,
  type RunKeyAction,
  type RunKeySlice,
} from "../../src/payrun/runkey/key";
import { runkey as en } from "../../src/i18n/en/runkey";
import { runkey as ar } from "../../src/i18n/ar/runkey";

type Create = Extract<RunKeyAction, { type: "runkey-create" }>;
const create = (s: RunKeySlice, period: string, key?: string,
  body?: string): Create => ({ type: "runkey-create", period,
  body: body ?? requestBody(period), key: key ?? nextKey(s.runKey, period),
  by: "Noor", on: "2026-11-30" });
const run = (s: RunKeySlice, a: RunKeyAction): RunKeySlice =>
  reduceRunKey(s, a);

describe("repeat-safe pay-run creation", () => {
  it("a double click is one run with one id", () => {
    const s0 = RUNKEY_INITIAL;
    const a = create(s0, "2026-11");
    const s2 = run(run(s0, a), a);
    expect(s2.runKey.runs).toHaveLength(1);
    expect(s2.runKey.last?.kind).toBe("repeat");
    expect(s2.runKey.last?.runId).toBe(s2.runKey.runs[0]?.id);
    expect(s2.runKey.absorbed).toBe(1);
  });

  it("a retry with the same key opens the same run", () => {
    const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
    const id = s1.runKey.runs[0]?.id;
    const s2 = run(s1, create(s1, "2026-11"));
    expect(s2.runKey.last).toMatchObject({ kind: "repeat", runId: id });
    expect(s2.runKey.runs).toHaveLength(1);
  });

  it("a retry after sign-off still returns the same run", () => {
    const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
    const id = s1.runKey.runs[0]?.id ?? "";
    const s2 = run(s1, { type: "runkey-sign-off", id, by: "Sam",
      on: "2026-11-30" });
    const s3 = run(s2, create(s2, "2026-11"));
    expect(s3.runKey.last).toMatchObject({ kind: "repeat", runId: id });
    expect(s3.runKey.runs[0]?.status).toBe("signed-off");
  });

  it("another key for a period that has a run is refused as existing",
    () => {
      const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
      const s2 = run(s1, create(s1, "2026-11", "other-key"));
      expect(s2.runKey.last?.kind).toBe("exists");
      expect(s2.runKey.runs).toHaveLength(1);
    });

  it("the October run in the story already exists", () => {
    const s = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-10"));
    expect(s.runKey.last).toMatchObject({ kind: "exists",
      runId: "run-2026-10" });
    expect(s.runKey.runs).toHaveLength(0);
  });

  it("the same key with another body is a conflict", () => {
    const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
    const key = nextKey(s1.runKey, "2026-11");
    const s2 = run(s1, create(s1, "2026-11", key, "something else"));
    expect(s2.runKey.last?.kind).toBe("conflict");
    expect(s2.runKey.runs).toHaveLength(1);
  });

  it("a different period gets a new key and a new run", () => {
    const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
    expect(nextKey(s1.runKey, "2026-12"))
      .not.toBe(nextKey(s1.runKey, "2026-11"));
    const s2 = run(s1, create(s1, "2026-12"));
    expect(s2.runKey.last?.kind).toBe("created");
    expect(s2.runKey.runs).toHaveLength(2);
  });

  it("void frees the period; the next key is new, the old one replays",
    () => {
      const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
      const id = s1.runKey.runs[0]?.id ?? "";
      const oldKey = nextKey(s1.runKey, "2026-11");
      const s2 = run(s1, { type: "runkey-void", id, by: "Noor",
        on: "2026-11-30" });
      expect(nextKey(s2.runKey, "2026-11")).not.toBe(oldKey);
      const s3 = run(s2, create(s2, "2026-11"));
      expect(s3.runKey.last?.kind).toBe("created");
      expect(s3.runKey.last?.runId).not.toBe(id);
      const s4 = run(s3, create(s3, "2026-11", oldKey));
      expect(s4.runKey.last).toMatchObject({ kind: "repeat", runId: id });
    });

  it("only a draft can be voided or signed off", () => {
    const s1 = run(RUNKEY_INITIAL, create(RUNKEY_INITIAL, "2026-11"));
    const id = s1.runKey.runs[0]?.id ?? "";
    const v = run(s1, { type: "runkey-void", id, by: "x", on: "d" });
    expect(run(v, { type: "runkey-sign-off", id, by: "x", on: "d" }))
      .toBe(v);
  });

  it("the messages have the same keys and placeholders in en and ar",
    () => {
      expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
      const ph = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort();
      for (const k of Object.keys(en) as (keyof typeof en)[]) {
        expect(ph(ar[k])).toEqual(ph(en[k]));
        expect(ar[k]).not.toMatch(/approved/i);
        expect(en[k]).not.toMatch(/approved/i);
      }
    });
});
