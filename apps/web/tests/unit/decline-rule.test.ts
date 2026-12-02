// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { reduce } from "../../src/demo/state";
import { DECLINE_PROBES } from "./decline-probes";

/**
 * The one rule for every decline in the product: no decline is recorded
 * without a valid reason (decline-reason.ts). This walks the decline
 * action types the source declares and fails when one has no probe, and
 * fails when a probe's decline is recorded without its reason.
 */

const VALID = "Team cover is needed that week.";
const REFUSED = ["", "   ", "ab", "x".repeat(201)];
const SRC = fileURLToPath(new URL("../../src", import.meta.url));

/** Every `.ts` and `.tsx` file under src, outside tests. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** The decline action types declared in the source: `type: "..."` names
 * for a decline, a reject or a decide (an undecide is not a decline). A
 * refusal to sign (an employee's own refusal, recorded by HR) is not a
 * decline by a decider and is not walked here. */
function declineTypesInSource(): string[] {
  const found = new Set<string>();
  const re = /type: "([a-z][a-z0-9-]*)"/g;
  for (const file of sourceFiles(SRC)) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(re)) {
      const name = m[1] ?? "";
      if (/undecide|undecline/.test(name)) continue;
      if (/decline|decide|reject/.test(name)) found.add(name);
    }
  }
  return [...found].sort();
}

/**
 * The two stores that name a decline by an `op` or an event `kind`
 * rather than a `type`: the files store and the intel log. Read from
 * those files only, so a `kind:` elsewhere (an audit line, a notice) is
 * never taken for a decline. Each name is `<action type>:<op or kind>`.
 */
const STORE_DECLINES: readonly { file: string; type: string }[] = [
  { file: "demo/files-state.ts", type: "files" },
  { file: "demo/intel-ops-state.ts", type: "ops-log" },
];

function storeDeclineTypes(): string[] {
  const found = new Set<string>();
  const re = /(?:op|kind): "([a-z][a-z0-9-]*)"/g;
  for (const { file, type } of STORE_DECLINES) {
    const text = readFileSync(join(SRC, file), "utf8");
    for (const m of text.matchAll(re)) {
      const name = m[1] ?? "";
      if (/decline/.test(name)) found.add(`${type}:${name}`);
    }
  }
  return [...found].sort();
}

describe("decline rule: every decline needs a valid reason", () => {
  it("the files store and the intel log declare the declines we walk", () => {
    expect(storeDeclineTypes()).toEqual([
      "files:ask-decline", "ops-log:bf-decline", "ops-log:cr-decline",
      "ops-log:ct-decline",
    ]);
  });

  it("every decline action type in the source has a probe", () => {
    const declared = [...declineTypesInSource(), ...storeDeclineTypes()]
      .sort();
    const probed = Object.keys(DECLINE_PROBES).sort();
    const missing = declared.filter((t) => !probed.includes(t));
    const stale = probed.filter((t) => !declared.includes(t));
    expect(missing).toEqual([]);
    expect(stale).toEqual([]);
  });

  for (const [type, probe] of Object.entries(DECLINE_PROBES)) {
    it(`${type} is refused without a valid reason`, () => {
      const s = probe.start();
      for (const reason of REFUSED) {
        expect(reduce(s, probe.decline(reason))).toBe(s);
      }
    });

    it(`${type} is recorded with a valid reason`, () => {
      const s = probe.start();
      expect(reduce(s, probe.decline(VALID))).not.toBe(s);
    });
  }
});
