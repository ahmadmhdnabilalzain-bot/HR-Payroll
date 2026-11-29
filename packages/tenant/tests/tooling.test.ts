import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildPack,
  diffPacks,
  lintPack,
  packJson,
  packSource,
  PACKS,
  resolvePack,
  runCli,
  scaffoldPack,
  SECTOR_PROFILES,
  SUB_PROFILES,
  type Io,
  type Json,
  type TenantPack,
} from "../src/index";
import { moduleIdsIn } from "../src/modules-scan";

const ROOT = new URL("../../..", import.meta.url).pathname;
const MODULES = moduleIdsIn(ROOT) ?? [];

/** A bundled pack with one change, rebuilt so its digest is right. */
function edited(id: string, edit: (c: Record<string, Json>) => void,
  extra: Partial<TenantPack["manifest"]> = {}): TenantPack {
  const p = PACKS[id]!;
  const config = JSON.parse(JSON.stringify(p.config)) as Record<string,
    Json>;
  edit(config);
  return buildPack({ packFormat: 1, manifest: { ...p.manifest, ...extra },
    config, assets: p.assets });
}
const rules = (p: unknown, known?: readonly string[]): string[] =>
  lintPack(p, known === undefined ? {} : { knownModules: known })
    .filter((f) => f.level === "error").map((f) => f.rule);

describe("lint: the bundled packs are clean, a planted fault is not", () => {
  it("every bundled pack has no error and no warning", () => {
    for (const [id, p] of Object.entries(PACKS)) {
      expect(lintPack(p, { knownModules: MODULES }), id).toEqual([]);
    }
  });

  it("finds the module ids by reading the web app's module files", () => {
    expect(MODULES.length).toBeGreaterThan(20);
    expect(new Set(MODULES).size).toBe(MODULES.length);
    expect(MODULES).toContain("commissions");
    // One id per module.ts file: a file the scan cannot read fails.
    const files = (dir: string): number => readdirSync(dir,
      { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory()
      ? files(`${dir}/${e.name}`) : e.name === "module.ts" ? 1 : 0), 0);
    expect(MODULES.length).toBe(files(`${ROOT}apps/web/src`));
  });

  it("a status claim in any string is an error", () => {
    const p = edited("najma", (c) => {
      (c["identity"] as Record<string, Json>)["letterhead"] = {
        tagline: "Fully compliant payroll", footer: "x" };
    });
    expect(rules(p)).toContain("claims");
  });

  it("another client's name is an error", () => {
    const p = edited("najma", (c) => {
      (c["identity"] as Record<string, Json>)["legalName"] =
        "Mirsal Demo Contracting";
    });
    expect(rules(p)).toContain("other-client");
  });

  it("another sector's vocabulary is an error, in its own sector not",
    () => {
      const p = edited("najma", (c) => {
        (c["identity"] as Record<string, Json>)["address"] =
          ["Teller hall"];
      });
      expect(rules(p)).toContain("vocabulary");
      const own = edited("elnilein", (c) => {
        (c["identity"] as Record<string, Json>)["address"] =
          ["Teller hall"];
      });
      expect(rules(own)).not.toContain("vocabulary");
    });

  it("a brand colour needs the demo mark and a sandbox tenant", () => {
    const p = edited("najma", (c) => {
      const l = (c["identity"] as Record<string, Json>)["letterhead"] as
        Record<string, Json>;
      l["brandColour"] = "#112233";
      c["kind"] = "production";
    });
    expect(rules(p)).toContain("demo-mark");
  });

  it("a pack that sets another profile than its layer is an error", () => {
    const p = edited("najma", (c) => {
      c["sector"] = { profile: "sme" };
    });
    expect(rules(p)).toContain("sector");
  });

  it("a changed pack, a secret and an unknown layer are refused", () => {
    const tampered = { ...PACKS["najma"]!, config: { ...PACKS["najma"]!
      .config, kind: "production" } };
    expect(rules(tampered)).toContain("valid");
    const secret = edited("najma", (c) => {
      c["words"] = { employer: "write to boss@example.com" };
    });
    expect(rules(secret)).toContain("valid");
    const layer = edited("najma", () => undefined,
      { extends: ["base@1", "sector-nowhere@1"] });
    expect(rules(layer)).toContain("extends");
    expect(rules({ packFormat: 2 })).toContain("schema");
  });

  it("an unknown module is an error only against a module list", () => {
    const p = edited("najma", (c) => {
      c["modules"] = { "no-such-module": { enabled: true, flags: {},
        settings: {} } };
    });
    expect(rules(p)).toEqual([]);
    expect(rules(p, MODULES)).toContain("valid");
  });

  it("warns about a missing Arabic form and an English word left in", () => {
    const p = edited("najma", (c) => {
      c["wordsAr"] = { employer: "Najma", site: "" };
    });
    const w = lintPack(p).filter((f) => f.level === "warn" &&
      f.rule === "arabic").map((f) => f.where);
    expect(w).toContain("wordsAr.employer");
  });
});

describe("diff", () => {
  it("a pack against itself is empty", () => {
    for (const p of Object.values(PACKS)) {
      const d = diffPacks(p, p);
      expect(d.ok && d.changes).toEqual([]);
    }
  });

  it("two clients differ in their words, route and modules", () => {
    const d = diffPacks(PACKS["najma"], PACKS["mirsal"]);
    expect(d.ok).toBe(true);
    const paths = d.changes.map((c) => c.path);
    expect(paths).toContain("payroll.wps");
    expect(paths).toContain("words.TheEmployer");
    expect(paths).toContain("modules.commissions");
    expect(d.summary.join("\n")).toContain("Module commissions");
    expect(d.changes.find((c) => c.path === "payroll.wps")?.layer)
      .toBe("sector");
  });

  it("names which side is invalid", () => {
    const d = diffPacks(PACKS["najma"], { packFormat: 2 });
    expect(d.ok).toBe(false);
    expect(d.problems.join()).toContain("second pack");
  });
});

describe("scaffold", () => {
  const at = "2026-11-29";
  const make = (sector: (typeof SECTOR_PROFILES)[number],
    sub: (typeof SUB_PROFILES)[number] | null = null) => scaffoldPack({
    id: "acme", name: "Acme Example Co", nameAr: "أكمي", sector,
    subProfile: sub, createdAt: at });

  it("makes a valid, resolvable pack for each sector and sub-profile",
    () => {
      const cases: [(typeof SECTOR_PROFILES)[number],
        (typeof SUB_PROFILES)[number] | null][] = [
        ...SECTOR_PROFILES.map((s) => [s, null] as [typeof s, null]),
        ...SUB_PROFILES.map((s) => ["sme", s] as ["sme", typeof s])];
      for (const [sector, sub] of cases) {
        const r = make(sector, sub);
        if (!r.ok) throw new Error(r.problems.join());
        const res = resolvePack(r.pack);
        expect(res.ok, `${sector} ${sub}`).toBe(true);
        if (!res.ok) continue;
        expect(res.config.sector).toEqual({ profile: sector,
          subProfile: sub });
        expect(res.config.identity.name).toBe("Acme Example Co");
        expect(res.config.words.employer).toBe("Acme Example Co");
        expect(rules(r.pack, MODULES), `${sector} ${sub}`).toEqual([]);
      }
    });

  it("invents nothing: no address, licence, phone, colour or logo", () => {
    const r = make("insurer");
    if (!r.ok) throw new Error(r.problems.join());
    const res = resolvePack(r.pack);
    if (!res.ok) throw new Error("no");
    const id = res.config.identity;
    expect(id.address).toEqual([]);
    expect(id.tradeLicence).toBeNull();
    expect(id.taxRegistrationNumber).toBeNull();
    expect(id.phone).toBeNull();
    expect(id.letterhead).toMatchObject({ brandColour: null,
      logoAssetId: null, demoMark: false });
    expect(res.config.kind).toBe("sandbox");
    // What is missing is said, not hidden.
    expect(lintPack(r.pack).map((f) => f.where))
      .toContain("identity.address");
  });

  it("refuses a bad id, a sub-profile on the wrong sector, a secret " +
    "and a bad date", () => {
    const bad = (over: Partial<Parameters<typeof scaffoldPack>[0]>) =>
      scaffoldPack({ id: "acme", name: "Acme", sector: "sme",
        createdAt: at, ...over });
    expect(bad({ id: "Acme Co" }).ok).toBe(false);
    expect(bad({ name: "  " }).ok).toBe(false);
    expect(bad({ sector: "insurer", subProfile: "retail" }).ok).toBe(false);
    expect(bad({ name: "mail boss@example.com" }).ok).toBe(false);
    expect(bad({ createdAt: "29/11/2026" }).ok).toBe(false);
    expect(bad({ sector: "nowhere" as "sme" }).ok).toBe(false);
  });

  it("the TypeScript form holds the same pack", () => {
    const r = make("sme", "retail");
    if (!r.ok) throw new Error("no");
    const { file, registration } = packSource(r.pack, "acme");
    const body = file.slice(file.indexOf("buildPack(") + 10,
      file.lastIndexOf(");"));
    const again = buildPack(JSON.parse(body) as never);
    expect(again.digest).toBe(r.pack.digest);
    expect(registration[0]).toContain('"../packs/acme"');
    expect(JSON.parse(packJson(r.pack))).toEqual(r.pack);
  });
});

describe("the command line", () => {
  const files = new Map<string, string>();
  const io: Io = {
    read: (p) => files.get(p) ?? null,
    writeNew: (p, t) => {
      if (files.has(p)) return false;
      files.set(p, t);
      return true;
    },
    today: () => "2026-11-29",
    moduleIds: () => MODULES,
  };
  const run = (...a: string[]) => runCli(a, io);

  it("lists, validates and lints the bundled packs", () => {
    expect(run("list").out.split("\n")).toHaveLength(
      Object.keys(PACKS).length);
    for (const id of Object.keys(PACKS)) {
      expect(run("lint", id).code, id).toBe(0);
      expect(run("validate", id).code, id).toBe(0);
    }
  });

  it("exits 1 for a faulty file and 2 for a missing one", () => {
    const p = edited("najma", (c) => {
      c["words"] = { employer: "Najma Demo Insurance",
        theEmployer: "guaranteed" };
    });
    files.set("bad.json", JSON.stringify(p));
    const r = run("lint", "bad.json");
    expect(r.code).toBe(1);
    expect(r.out).toContain("claims");
    // validate stops only what makes a pack invalid.
    expect(run("validate", "bad.json").code).toBe(0);
    expect(run("lint", "nope.json").code).toBe(2);
    files.set("junk.json", "{");
    expect(run("lint", "junk.json").code).toBe(2);
  });

  it("--strict turns a warning into a failure", () => {
    const r = run("scaffold", "--id", "acme", "--name", "Acme", "--sector",
      "sme", "--out", "acme.json");
    expect(r.code).toBe(0);
    expect(run("lint", "acme.json").code).toBe(0);
    expect(run("lint", "acme.json", "--strict").code).toBe(1);
  });

  it("scaffold never overwrites a file", () => {
    expect(run("scaffold", "--id", "acme", "--name", "Acme", "--sector",
      "sme", "--out", "acme.json").code).toBe(2);
  });

  it("scaffold prints the registration lines for the TypeScript form",
    () => {
      const r = run("scaffold", "--id", "beta", "--name", "Beta Co",
        "--sector", "insurer", "--format", "ts");
      expect(r.code).toBe(0);
      expect(r.out).toContain('import { BETA } from "../packs/beta";');
      expect(r.out).toContain('"beta": BETA,');
    });

  it("diffs two packs, a pack and a file", () => {
    const r = run("diff", "najma", "mirsal");
    expect(r.code).toBe(0);
    expect(r.out).toContain("payroll.wps");
    expect(run("diff", "najma", "acme.json").code).toBe(0);
    expect(run("diff", "najma").code).toBe(2);
  });

  it("bad flags and commands print the usage", () => {
    expect(run("scaffold", "--wat").code).toBe(2);
    expect(run("scaffold", "--id").code).toBe(2);
    expect(run("nonsense").out).toContain("usage:");
    expect(run("scaffold", "--id", "x").code).toBe(2);
  });
});
