import { describe, expect, it } from "vitest";
import { BASE } from "../layers/base";
import {
  OPTIONAL_MODULES_HOSPITALITY,
  OPTIONAL_MODULES_LOGISTICS,
  SUB_HOSPITALITY,
  SUB_LOGISTICS,
} from "../layers/subprofiles";
import {
  CLAIM_PATTERN,
  canonical,
  dependencyProblems,
  LAYERS,
  PACKS,
  resolveLayers,
  resolvePack,
  sha256,
  stringsAt,
  type Json,
  type LayerInput,
} from "../src/index";
import { moduleIdsIn } from "../src/modules-scan";

const ROOT = new URL("../../../", import.meta.url).pathname;
const MODULES = moduleIdsIn(ROOT) ?? [];
const SME = LAYERS["sector-sme@1"]!;
const SUBS: [string, LayerInput][] = [["hospitality", SUB_HOSPITALITY],
  ["logistics", SUB_LOGISTICS]];
const client: LayerInput = { name: "client", id: "t", version: "1",
  config: { identity: { name: "Demo Co" } } };

/** Hashes taken before the sub-profile layers existed (UAE-012). */
const BEFORE: Record<string, [string, string]> = {
  zarqan: ["a4f0e2db1d6688d4e331ecd6920b00ddd19230c6cc7c2f6c9992851f020939e6",
    "8b0e19cd897c109d6c5cf212b861e3dd1c6c42cb0926fddfc61c815d32ad4388"],
  najma: ["45de50508d0c63e7a831ff89788cae2723a3c2484fe05adc1deb2bf2472a0aa1",
    "91eab29fdad1647eac48b077386bba098b3b6b27242e6aba6b8a7b429ad16b3b"],
  mirsal: ["7013aad5b4d912e48e7eb9710d2a913e35efa756ec16602f71275e3056e3a152",
    "f647e176f17c34857eb9c8c9cd8f3b867041ba38975c64338d45560454a02fe8"],
  elnilein: ["106d48f60df424db49a73819b44d980d5e1232feec8f9de277216b54842b3e7c",
    "e08493ab8a7735d69f664a97f3e22ea482785925438e12dad7099ebc905e653a"],
};

const holes = (s: string): string[] =>
  (s.match(/\{\w+\}/g) ?? []).sort();

describe.each(SUBS)("sub-profile layer %s", (name, layer) => {
  const resolved = () => {
    const r = resolveLayers([BASE, SME, layer, client]);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    return r;
  };

  it("validates and merges over base and sector without a clash", () => {
    const r = resolved();
    expect(r.config.sector).toEqual({ profile: "sme", subProfile: name });
    expect(r.provenance["words.site"]).toBe("sub-profile");
    expect(r.provenance["payroll.wps"]).toBe("sector");
    expect(r.config.modules["shifts"]?.enabled).toBe(true);
    expect(r.config.modules["fleet"]?.enabled).toBe(true);
  });

  it("is registered and turns on only modules the build ships", () => {
    expect(LAYERS[`sub-${name}@1`]).toBe(layer);
    const r = resolved();
    const manifests = MODULES.map((id) => ({ id }));
    expect(dependencyProblems(r.config, manifests)).toEqual([]);
    for (const id of Object.keys(r.config.modules)) {
      expect(MODULES, id).toContain(id);
    }
  });

  it("Arabic words have parity and the same placeholders", () => {
    const r = resolved();
    for (const k of Object.keys(r.config.words) as
      (keyof typeof r.config.words)[]) {
      const en = r.config.words[k];
      const ar = r.config.wordsAr[k];
      expect(ar === "", `wordsAr.${k}`).toBe(en === "");
      expect(holes(ar)).toEqual(holes(en));
    }
    const all = Object.values(r.config.modules)
      .map((m) => m.settings);
    for (const s of all) {
      for (const [k, v] of Object.entries(s)) {
        const m = /^(term|payComponent)\.(.+)$/.exec(k);
        if (m === null) continue;
        const ar = s[`${m[1]}Ar.${m[2]}`];
        expect(typeof ar, `${k} has an Arabic form`).toBe("string");
        expect(/[؀-ۿ]/.test(String(ar))).toBe(true);
        expect(holes(String(ar))).toEqual(holes(String(v)));
      }
      for (const k of Object.keys(s)) {
        const m = /^(term|payComponent)Ar\.(.+)$/.exec(k);
        if (m !== null) expect(s[`${m[1]}.${m[2]}`], k).toBeDefined();
      }
    }
  });

  it("holds starting values only: no amount, no legal claim", () => {
    const r = resolved();
    for (const m of Object.values(r.config.modules)) {
      expect(m.settings["startingValuesOnly"]).toBe(true);
    }
    const texts = stringsAt(layer.config as Json).map((s) => s.text);
    for (const t of texts) expect(CLAIM_PATTERN.test(t), t).toBe(false);
    const json = JSON.stringify(layer.config);
    expect(/AED|\bdirham|\d+\s?%|"(amount|rate|price)/i.test(json))
      .toBe(false);
    expect(r.config.payroll).toEqual({ wps: "required",
      wageDueDate: "applies" });
  });

  it("a client patch still wins over the layer", () => {
    const r = resolveLayers([BASE, SME, layer, { ...client, config: {
      words: { site: "venue" } } }]);
    expect(r.ok && r.config.words.site).toBe("venue");
    expect(r.ok && r.provenance["words.site"]).toBe("client");
  });

  it("does not change the layer it is given", () => {
    const before = JSON.stringify(layer);
    resolved();
    expect(JSON.stringify(layer)).toBe(before);
  });
});

describe("optional modules not yet registered", () => {
  it("are listed as data, outside config.modules", () => {
    for (const [ids, layer] of [[OPTIONAL_MODULES_HOSPITALITY,
      SUB_HOSPITALITY], [OPTIONAL_MODULES_LOGISTICS, SUB_LOGISTICS]] as
      const) {
      expect(new Set(ids).size).toBe(ids.length);
      const named = Object.keys((layer.config["modules"] as
        Record<string, Json>));
      for (const id of ids) expect(named).not.toContain(id);
    }
    expect(OPTIONAL_MODULES_HOSPITALITY).toContain("tempstaff");
    expect(OPTIONAL_MODULES_LOGISTICS).not.toContain("tempstaff");
  });

  it("a client may name one: tolerated without a list, flagged against " +
    "a list that lacks it (as the pack tests treat unknown modules)", () => {
    const tmp: LayerInput = { ...client, config: { modules: { tempstaff: {
      enabled: true, flags: {}, settings: {} } } } };
    const r = resolveLayers([BASE, SME, SUB_HOSPITALITY, tmp]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const without = MODULES.filter((m) => m !== "tempstaff")
      .map((id) => ({ id }));
    expect(dependencyProblems(r.config, without).map((p) => p.module))
      .toContain("tempstaff");
    expect(dependencyProblems(r.config, [...without, { id: "tempstaff" }]))
      .toEqual([]);
  });
});

describe("the default and the other packs do not move", () => {
  it("resolve byte-identical to before (config and provenance)", () => {
    for (const [id, [cfg, prov]] of Object.entries(BEFORE)) {
      const r = resolvePack(PACKS[id]!);
      expect(r.ok, id).toBe(true);
      if (!r.ok) continue;
      expect(sha256(canonical(r.config)), id).toBe(cfg);
      expect(sha256(canonical(r.provenance)), id).toBe(prov);
    }
  });

  it("no bundled pack extends a sub-profile layer", () => {
    for (const p of Object.values(PACKS)) {
      expect(p.manifest.extends.some((e) => e.startsWith("sub-"))).toBe(false);
    }
  });
});
