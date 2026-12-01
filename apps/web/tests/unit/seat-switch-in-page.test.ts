import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { FEATURE_OFF, type FeatureOn, mirrorFeatures }
  from "../../src/feature-switch/mirror";
import { areasFor, routeOf, WORD, WORD_ICON }
  from "../../src/nav/registry";
import type { SsoSetting } from "../../src/sso/state";
import { canSwitchSeatInPage } from "../../src/shell/sign-in-policy";
import { commands } from "../../src/shell/commands";
import { createT } from "../../src/i18n/t";
import { WEB_ROOT } from "../helpers/files";

/** A state whose single sign-on lock or code step is on, or neither. */
// The single sign-on switch is read from the feature mirror (as the app
// does, in DemoProvider), so the mirror is set alongside the state.
const withSwitches = (lock: boolean, code: boolean)
  : { sso: { setting: SsoSetting }; featureOn: FeatureOn } => {
  const featureOn = { ...FEATURE_OFF, sso: lock, "sign-in-code": code };
  mirrorFeatures(featureOn as never);
  return { sso: { setting: { on: lock, require: lock, breakGlassId: null,
    issuer: "https://login.zarqan-demo.example", clientRef: "sso/client-id",
    claim: "email", domains: ["zarqan-demo.test"] } }, featureOn };
};

afterAll(() => mirrorFeatures(FEATURE_OFF));

describe("the in-page person switch: one rule for every page", () => {
  it("is off while the single sign-on lock is on", () => {
    expect(canSwitchSeatInPage(withSwitches(true, false))).toBe(false);
  });

  it("is off while the mobile-code step is on", () => {
    expect(canSwitchSeatInPage(withSwitches(false, true))).toBe(false);
  });

  it("is on with both switches off, as before", () => {
    expect(canSwitchSeatInPage(withSwitches(false, false))).toBe(true);
  });
});

describe("the command palette lists no switch while the rule refuses", () => {
  const data = buildDemoData();
  const t = createT("en");
  const list = (sw: { sso: unknown; featureOn: unknown }) => {
    const state = { ...INITIAL, role: "hr", signedIn: true, ...sw } as
      DemoState;
    return commands({ data, state, dispatch: () => undefined, t, lang: "en",
      toggleTheme: () => undefined, toggleLang: () => undefined,
      switchRole: () => undefined,
      areas: areasFor({ role: "hr", grants: [] }).map((a) => ({ id: a.id,
        label: a.label.en, icon: WORD_ICON[a.section],
        hint: t(WORD[a.section]), keywords: a.keywords ?? "",
        route: routeOf(a, { data, state }) })),
      peopleShown: true, payRunShown: true, timeOffShown: true,
      run: { canDecide: false } as never, month: "October" })
      .filter((c) => c.id.startsWith("role:")).map((c) => c.id);
  };

  it("with the lock on, no switch of person is listed", () => {
    expect(list(withSwitches(true, false))).toEqual([]);
  });

  it("with the code step on, no switch of person is listed", () => {
    expect(list(withSwitches(false, true))).toEqual([]);
  });

  it("with both switches off, the switches are listed as before", () => {
    expect(list(withSwitches(false, false)).length).toBeGreaterThan(0);
  });
});

describe("the four pay shortcuts are guarded by the one rule", () => {
  const SITES = [
    "src/payrun/ApproveStep.tsx",
    "src/pay/Expenses.tsx",
    "src/pay/parts.tsx",
  ];

  it.each(SITES)("%s renders its switch only when the rule allows it",
    (file) => {
      const src = readFileSync(join(WEB_ROOT, file), "utf8");
      expect(src).toMatch(/canSwitchSeatInPage\(state\)/);
      expect(src).toMatch(/switchRole\(/);
      expect(src).toMatch(/import \{ canSwitchSeatInPage \} from/);
    });

  it("the palette and useSwitchRole use the same rule", () => {
    expect(readFileSync(join(WEB_ROOT, "src/shell/commands.ts"), "utf8"))
      .toMatch(/canSwitchSeatInPage\(e\.state\)/);
    expect(readFileSync(join(WEB_ROOT, "src/demo/actions.ts"), "utf8"))
      .toMatch(/canSwitchSeatInPage\(state\)/);
  });
});
