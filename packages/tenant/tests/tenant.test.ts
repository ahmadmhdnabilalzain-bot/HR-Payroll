import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { BASE } from "../layers/base";
import { SECTOR_BANK, SECTOR_INSURER } from "../layers/sectors";
import {
  buildPack,
  CLAIM_PATTERN,
  canonical,
  defineManifest,
  dependencyProblems,
  diffConfig,
  digestMatches,
  dryRunApply,
  enabled,
  fillWords,
  LAYERS,
  mergeLayers,
  PACKS,
  resolveLayers,
  resolvePack,
  resolveSector,
  scanForSecrets,
  sha256,
  summarise,
  validateManifests,
  type Json,
  type LayerInput,
  type PackBody,
  type TenantConfig,
} from "../src/index";

const zarqan = PACKS["zarqan"]!;
const resolved = (): TenantConfig => {
  const r = resolvePack(zarqan);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const below = (): LayerInput[] => zarqan.manifest.extends
  .map((id) => LAYERS[id]!);

const client = (config: Record<string, Json>): LayerInput =>
  ({ name: "client", id: "t", version: "1", config });

describe("sha256", () => {
  it("matches node crypto and canonical sorts keys", () => {
    for (const s of ["", "abc", "x".repeat(1000), "سارة علي"]) {
      expect(sha256(s)).toBe(createHash("sha256").update(s, "utf8")
        .digest("hex"));
    }
    expect(canonical({ b: 1, a: [2, { d: 3, c: 4n }] }))
      .toBe('{"a":[2,{"c":"4","d":3}],"b":1}');
  });
});

describe("layers and merge", () => {
  it("the base alone is a complete, valid config", () => {
    expect(resolveLayers([BASE]).ok).toBe(true);
  });

  it("the demo bank resolves: bank words, salary file excluded", () => {
    const c = resolved();
    expect(c.sector.profile).toBe("bank");
    expect(c.payroll.wps).toBe("excluded");
    expect(c.words.theEmployer).toBe("the bank");
    expect(c.words.payrollBank).toBe("the bank");
    expect(c.words.employer).toBe("Zarqan Demo Bank");
  });

  it("scalars replace, objects merge, arrays replace", () => {
    const m = mergeLayers([BASE, client({
      words: { site: "depot" }, identity: { address: ["a"] } })]);
    const v = m.value as { words: Record<string, string>;
      identity: { address: string[]; name: string } };
    expect(v.words["site"]).toBe("depot");
    expect(v.words["sites"]).toBe("sites");
    expect(v.identity.address).toEqual(["a"]);
    expect(v.identity.name).toBe("");
  });

  it("keyed arrays patch with $add, $remove, $set in that order", () => {
    const withTwo = client({ expiry: { kinds: [
      { id: "visa", warnDays: [60], owner: "hr" },
      { id: "card", warnDays: [30], owner: "hr" }] } });
    const patch: LayerInput = { name: "client", id: "p", version: "1",
      config: { expiry: { kinds: {
        $add: [{ id: "id", warnDays: [7], owner: "hr" }],
        $remove: ["card"],
        $set: { visa: { warnDays: [90, 30] } } } } } };
    const r = resolveLayers([BASE, withTwo, patch]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.config.expiry.kinds).toEqual([
      { id: "visa", warnDays: [90, 30], owner: "hr" },
      { id: "id", warnDays: [7], owner: "hr" }]);
  });

  it("a patch naming a missing id is an error, not a silent skip", () => {
    const m = mergeLayers([BASE, client({ expiry: { kinds: {
      $remove: ["nope"] } } })]);
    expect(m.errors.map((e) => e.message)).toEqual([
      '$remove: no id "nope"']);
  });

  it("records the layer that set each leaf", () => {
    const r = resolvePack(zarqan);
    if (!r.ok) throw new Error("not ok");
    expect(r.provenance["payroll.wps"]).toBe("sector");
    expect(r.provenance["identity.name"]).toBe("client");
    expect(r.provenance["identity.currency"]).toBe("base");
  });

  it("a lower layer cannot weaken a locked floor", () => {
    const r = resolveLayers([BASE, client({
      security: { stepUpIbanChange: false, passwordMinLength: 8 },
      access: { chairmanReadOnly: false } })]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const keys = r.problems.map((p) => p.where).sort();
    expect(keys).toEqual(["access.chairmanReadOnly",
      "security.passwordMinLength", "security.stepUpIbanChange"]);
    expect(r.problems[0]?.message).toContain("client:t");
  });

  it("a lower layer may raise a floor", () => {
    const r = resolveLayers([BASE, client({
      security: { passwordMinLength: 16, sessionIdleMinutes: 10 } })]);
    expect(r.ok).toBe(true);
  });

  it("unknown keys and wrong types are errors with their path", () => {
    const r = resolveLayers([BASE, client({ payroll: { wps: "maybe" },
      colour: "red" })]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const where = r.problems.map((p) => p.where);
    expect(where).toContain("payroll.wps");
    expect(r.problems.some((p) => p.message.includes("colour")
      || p.where === "")).toBe(true);
  });

  it("four layers: a sub-profile sits between the sector and the client",
    () => {
      const sub: LayerInput = { name: "sub-profile", id: "sub-hospitality",
        version: "1", config: { sector: { subProfile: "hospitality" },
          words: { site: "outlet", sites: "outlets" } } };
      const r = resolveLayers([BASE, LAYERS["sector-sme@1"]!, sub,
        client({ words: { sites: "venues" } })]);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.config.sector.subProfile).toBe("hospitality");
      expect(r.config.words.site).toBe("outlet");
      expect(r.config.words.sites).toBe("venues");
      expect(r.provenance["words.site"]).toBe("sub-profile");
      expect(r.provenance["words.sites"]).toBe("client");
      expect(r.provenance["payroll.wps"]).toBe("sector");
    });

  it("layers out of order are refused (a lock binds only later layers)",
    () => {
      const weak = client({ security: { passwordMinLength: 4 } });
      const r = resolveLayers([weak, BASE]);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.problems[0]?.message).toContain("comes after client");
      const sector = resolveLayers([LAYERS["sector-sme@1"]!, BASE]);
      expect(sector.ok).toBe(false);
    });

  it("does not change the layers it is given", () => {
    const before = JSON.stringify([BASE, SECTOR_BANK]);
    resolveLayers([BASE, SECTOR_BANK]);
    expect(JSON.stringify([BASE, SECTOR_BANK])).toBe(before);
  });
});

describe("packs", () => {
  it("the digest is stable and covers manifest, config and assets", () => {
    expect(digestMatches(zarqan)).toBe(true);
    expect(buildPack({ ...zarqan }).digest).toBe(zarqan.digest);
    const body: PackBody = { ...zarqan };
    const other = buildPack({ ...body, config: { ...zarqan.config,
      kind: "production" } });
    expect(other.digest).not.toBe(zarqan.digest);
    expect(digestMatches({ ...zarqan, assets: { logo: "sha256-" +
      "a".repeat(64) } })).toBe(false);
  });

  it("key order does not change the digest", () => {
    const a = buildPack({ ...zarqan, config: { b: 1, a: 2 } });
    const b = buildPack({ ...zarqan, config: { a: 2, b: 1 } });
    expect(a.digest).toBe(b.digest);
  });

  it("finds secrets and personal data, not references", () => {
    const hits = scanForSecrets({
      a: "AE070331234567890123456", b: "784-1990-1234567-1",
      c: "hr@example.com", d: { apiToken: "abc" }, e: { secretRef: "" },
      f: "plain words", g: ["sk_live_abcdefgh12345678"] } as Json);
    expect(hits.map((h) => h.path).sort()).toEqual(["a", "b", "c",
      "d.apiToken", "g[0]"]);
  });
});

describe("diff", () => {
  it("lists each changed path with its layer and plain words", () => {
    const a = resolved();
    const b = { ...a, payroll: { ...a.payroll, wps: "required" as const } };
    const ch = diffConfig(a as unknown as Json, b as unknown as Json,
      { "payroll.wps": "client" });
    expect(ch).toEqual([{ path: "payroll.wps", kind: "changed",
      before: "excluded", after: "required", layer: "client" }]);
    expect(summarise(ch)).toEqual(['payroll.wps: "excluded" to ' +
      '"required".']);
  });

  it("compares keyed arrays item by item", () => {
    const a = { k: [{ id: "x", n: 1 }, { id: "y", n: 2 }] };
    const b = { k: [{ id: "x", n: 1 }, { id: "z", n: 3 }] };
    const ch = diffConfig(a, b);
    expect(ch.map((c) => `${c.kind} ${c.path}`)).toEqual([
      "removed k[y]", "added k[z]"]);
  });
});

describe("module registry", () => {
  const m = (id: string, more: object = {}) => defineManifest({ id, ...more });

  it("accepts a sound set", () => {
    expect(validateManifests([m("pay-run"), m("recon", {
      requires: ["pay-run"], words: ["payrollBank"] })])).toEqual([]);
  });

  it("finds duplicates, missing requires, cycles, words, permissions", () => {
    const p = validateManifests([m("a", { requires: ["b"] }),
      m("b", { requires: ["a"] }), m("e"), m("e"), m("c", { requires: ["zz"],
        words: ["nope"], permissions: ["x.read"] }),
      m("d", { permissions: ["x.read"] })]);
    const text = p.map((x) => `${x.module}: ${x.message}`);
    expect(text).toContain("e: duplicate module id");
    expect(text).toContain('c: requires "zz", which is not registered');
    expect(text).toContain('c: uses the unknown word "nope"');
    expect(text).toContain('d: permission "x.read" is also declared by c');
    expect(text.some((t) => t.endsWith("is in a requires cycle"))).toBe(true);
  });

  it("a default must satisfy the settings fragment", async () => {
    const { z } = await import("zod");
    const bad = defineManifest({ id: "q", settings: z.object({
      n: z.number() }), defaults: { base: { n: "x" }, bank: { n: 1 } } });
    expect(validateManifests([bad]).map((x) => x.message)).toEqual([
      "the base default does not satisfy the settings"]);
  });

  it("enabled follows the config, then the sector default", () => {
    const c = resolved();
    const ms = [m("recon"), m("field", { sectors: ["sme"] })];
    expect(enabled(c, "recon", ms)).toBe(true);
    expect(enabled(c, "field", ms)).toBe(false);
    expect(enabled({ ...c, modules: { field: { enabled: true, flags: {},
      settings: {} } } }, "field", ms)).toBe(true);
  });

  it("flags a module whose dependency is off", () => {
    const c = { ...resolved(), modules: { recon: { enabled: true,
      flags: {}, settings: {} }, "pay-run": { enabled: false, flags: {},
      settings: {} } } };
    const ms = [m("pay-run"), m("recon", { requires: ["pay-run"] })];
    expect(dependencyProblems(c, ms)).toEqual([{ module: "recon",
      message: 'needs "pay-run", which is off' }]);
  });
});

describe("dry run", () => {
  const manifests = [defineManifest({ id: "pay-run" }),
    defineManifest({ id: "recon", requires: ["pay-run"] })];
  const smeBelow = [LAYERS["base@1"]!, LAYERS["sector-sme@1"]!];
  const smePack = buildPack({ packFormat: 1, manifest: { id: "p",
    kind: "client", extends: ["base@1", "sector-sme@1"], version: "1",
    createdAt: "2026-11-29", author: "t" },
  config: { identity: { name: "Dana Test" },
    modules: { recon: { enabled: false, flags: {}, settings: {} } } },
  assets: {} });

  it("reports the diff and the impact, and writes nothing", () => {
    const current = resolved();
    const frozen = JSON.stringify(current);
    const r = dryRunApply({ current, pack: smePack, below: smeBelow,
      manifests });
    expect(r.ok).toBe(true);
    expect(r.writes).toBe(0);
    expect(r.changes.map((c) => c.path)).toContain("payroll.wps");
    expect(r.impact).toEqual([{ module: "recon", effect: "hidden",
      note: expect.stringContaining("records stay") }]);
    expect(JSON.stringify(current)).toBe(frozen);
  });

  it("refuses a bad digest, a secret, a lock break, a missing pack", () => {
    const tampered = { ...smePack, config: { ...smePack.config,
      identity: { name: "Other" } } };
    expect(dryRunApply({ current: null, pack: tampered, below: smeBelow,
      manifests }).problems.map((p) => p.where)).toContain("digest");
    const leaky = buildPack({ ...smePack, config: { identity: {
      name: "Dana", phone: "hr@dana.example" } } });
    expect(dryRunApply({ current: null, pack: leaky, below: smeBelow,
      manifests }).problems[0]?.where).toBe("identity.phone");
    const weak = buildPack({ ...smePack, config: { security: {
      passwordMinLength: 4 } } });
    expect(dryRunApply({ current: null, pack: weak, below: smeBelow,
      manifests }).ok).toBe(false);
    expect(dryRunApply({ current: null, pack: { packFormat: 2 },
      below: smeBelow, manifests }).ok).toBe(false);
  });

  it("refuses layers that are not the ones the pack extends", () => {
    const swapped = [LAYERS["sector-sme@1"]!, LAYERS["base@1"]!];
    const r = dryRunApply({ current: null, pack: smePack,
      below: swapped, manifests });
    expect(r.ok).toBe(false);
    expect(r.problems[0]?.where).toBe("extends");
    const few = dryRunApply({ current: null, pack: smePack,
      below: [LAYERS["base@1"]!], manifests });
    expect(few.ok).toBe(false);
  });

  it("flags a module switched on without its dependency", () => {
    const p = buildPack({ ...smePack, config: { modules: {
      "pay-run": { enabled: false, flags: {}, settings: {} },
      recon: { enabled: true, flags: {}, settings: {} } } } });
    const r = dryRunApply({ current: null, pack: p, below: smeBelow,
      manifests });
    expect(r.problems).toEqual([{ where: "modules.recon",
      message: 'needs "pay-run", which is off' }]);
  });

  it("the same pack gives the same config and digest every time", () => {
    const a = dryRunApply({ current: null, pack: smePack, below: smeBelow,
      manifests });
    const b = dryRunApply({ current: null, pack: smePack,
      below: smeBelow, manifests });
    expect(a.config).toEqual(b.config);
    expect(sha256(canonical(a.config as unknown as Json)))
      .toBe(sha256(canonical(b.config as unknown as Json)));
    // Apply, rollback and the version history are step 12.
  });
});

describe("sectors", () => {
  it("set the salary-file route and the words (spec 2.2)", () => {
    const by = (s: "bank" | "insurer" | "sme") => resolveSector(s);
    expect(by("bank").payroll.wps).toBe("excluded");
    expect(by("insurer").payroll.wps).toBe("unconfirmed");
    expect(by("sme").payroll.wps).toBe("required");
    expect(by("sme").words.fileFormat).toBe("SIF");
    expect(by("bank").words.fileFormat).toBe("");
    // The two senses of "bank": one for the bank, two for the others.
    expect(by("bank").words.theEmployer).toBe(by("bank").words.payrollBank);
    expect(by("insurer").words.theEmployer)
      .not.toBe(by("insurer").words.payrollBank);
  });

  it("have Arabic words too, for every key", () => {
    const c = resolveSector("bank");
    expect(Object.keys(c.wordsAr).sort()).toEqual(Object.keys(c.words)
      .sort());
    expect(c.wordsAr.payrollBank).toBe("البنك");
  });

  it("never state the route as lawful (no claim in any layer)", () => {
    const text = JSON.stringify([LAYERS["base@1"], LAYERS["sector-bank@1"],
      LAYERS["sector-insurer@1"], LAYERS["sector-sme@1"]]);
    expect(text).not.toMatch(/lawful|compliant|exempt|certified/i);
  });
});

describe("the demo packs (insurer and small company)", () => {
  const cfg = (id: string): TenantConfig => {
    const r = resolvePack(PACKS[id]!);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    return r.config;
  };

  it("resolve, carry their digest and hold no secret or personal data",
    () => {
      for (const id of ["najma", "mirsal"]) {
        const p = PACKS[id]!;
        expect(digestMatches(p)).toBe(true);
        expect(scanForSecrets(p.config as Json)).toEqual([]);
        expect(cfg(id).kind).toBe("sandbox");
      }
    });

  it("the insurer: its own words, route not confirmed, two modules on",
    () => {
      const c = cfg("najma");
      expect(c.words.employer).toBe("Najma Demo Insurance");
      expect(c.words.theEmployer).toBe("the insurer");
      expect(c.payroll.wps).toBe("unconfirmed");
      expect(c.modules["commissions"]?.enabled).toBe(true);
      expect(c.modules["regulated-roles"]?.enabled).toBe(true);
      expect(c.regulated.roles.length).toBeGreaterThan(0);
      expect(JSON.stringify(c)).not.toMatch(/Zarqan|the bank\b/i);
    });

  it("a real insurer starts with commissions off (register IN01); the " +
    "regulated-role register stays on (IN02)", () => {
    const m = SECTOR_INSURER.config.modules as Record<string,
      { enabled: boolean }>;
    expect(m["commissions"]?.enabled).toBe(false);
    expect(m["regulated-roles"]?.enabled).toBe(true);
  });

  it("the small company: the route is required, no insurer module", () => {
    const c = cfg("mirsal");
    expect(c.sector).toEqual({ profile: "sme", subProfile: "construction" });
    expect(c.payroll.wps).toBe("required");
    expect(c.modules["commissions"]).toBeUndefined();
    expect(c.modules["regulated-roles"]).toBeUndefined();
    expect(c.words.employer).toBe("Mirsal Demo Contracting");
  });

  it("the bank pack names neither insurer module", () => {
    const c = cfg("zarqan");
    expect(c.modules["commissions"]).toBeUndefined();
    expect(c.regulated.enabled).toBe(false);
  });
});

describe("words", () => {
  it("fills known words and leaves unknown ones visible", () => {
    const w = resolved().words;
    expect(fillWords("{TheEmployer} checks {thing}", w))
      .toBe("The bank checks {thing}");
  });
});

describe("the client pack (El Nilein Bank, bank layer)", () => {
  const pack = PACKS["elnilein"]!;
  const cfg = (): TenantConfig => {
    const r = resolvePack(pack);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    return r.config;
  };
  const strings = (v: Json): string[] => typeof v === "string" ? [v]
    : Array.isArray(v) ? v.flatMap(strings)
      : v !== null && typeof v === "object"
        ? Object.values(v).flatMap(strings) : [];

  it("validates, carries its digest and holds no secret or personal " +
    "data", () => {
    expect(digestMatches(pack)).toBe(true);
    expect(scanForSecrets(pack.config as Json)).toEqual([]);
    const c = cfg();
    expect(c.kind).toBe("sandbox");
    expect(c.sector.profile).toBe("bank");
    expect(pack.manifest.extends).toEqual(["base@1", "sector-bank@1"]);
    expect(pack.seed).toBeUndefined();
  });

  it("the digest is fixed by its content, and edits move it", () => {
    expect(pack.digest).toMatch(/^sha256-[0-9a-f]{64}$/);
    expect(buildPack({ ...pack, config: { ...pack.config } }).digest)
      .toBe(pack.digest);
    const other = buildPack({ ...pack, manifest: { ...pack.manifest,
      version: "1.0.1" } });
    expect(other.digest).not.toBe(pack.digest);
  });

  it("the demo bank's pack is untouched and the tenants differ", () => {
    expect(PACKS["zarqan"]!.digest).toBe("sha256-95a6797751a69fca4b33f756" +
      "abbe82c4fde4669e7d027997f7d2a703349cd059");
    const z = resolved();
    expect(z.identity.letterhead.brandColour).toBeNull();
    expect(z.identity.letterhead.demoMark).toBe(false);
    expect(z.identity.letterhead.logoAssetId).toBeNull();
    const c = cfg();
    expect(c.identity.name).toBe("El Nilein Bank");
    expect(c.identity.nameAr).toBe("بنك النيلين");
    expect(c.words.employer).toBe("El Nilein Bank");
    expect(c.words.theEmployer).toBe("the bank");
    expect(c.payroll.wps).toBe(z.payroll.wps);
  });

  it("states only public details: no licence, tax number or e-mail",
    () => {
      const c = cfg();
      expect(c.identity.tradeLicence).toBeNull();
      expect(c.identity.taxRegistrationNumber).toBeNull();
      expect(strings(pack.config as Json).join("\n"))
        .not.toMatch(/@|\bP\.?O\.? Box\b|\blicen[cs]e number\b/i);
      expect(c.identity.address).toEqual(["Sultan Bin Nahyan Building",
        "Al Danah Zone 1", "Abu Dhabi", "Tel +971 2 626 9995"]);
    });

  it("a brand colour or a logo slot comes with the demo mark and " +
    "a sandbox tenant (24u)", () => {
    for (const p of Object.values(PACKS)) {
      const r = resolvePack(p);
      if (!r.ok) throw new Error(JSON.stringify(r.problems));
      const l = r.config.identity.letterhead;
      if (l.brandColour !== null || l.logoAssetId !== null) {
        expect([p.manifest.id, l.demoMark, r.config.kind])
          .toEqual([p.manifest.id, true, "sandbox"]);
      }
    }
    const l = cfg().identity.letterhead;
    expect(l.brandColour).toBe("#312782");
    expect(l.logoAssetId).toBe("elnilein-logo");
    expect(pack.assets).toEqual({});
  });

  it("a brand colour must be a six-digit hex", () => {
    const r = resolveLayers([...below(), client({ identity: {
      letterhead: { brandColour: "indigo" } } })]);
    expect(r.ok).toBe(false);
  });

  it("no pack, layer or word claims a legal or regulatory status", () => {
    const text = [...Object.values(PACKS).map((p) => p.config),
      ...Object.values(LAYERS).map((l) => l.config)]
      .flatMap((c) => strings(c as Json)).join("\n");
    // One definition, shared with the pack lint (lint.ts).
    expect(text).not.toMatch(CLAIM_PATTERN);
  });
});
