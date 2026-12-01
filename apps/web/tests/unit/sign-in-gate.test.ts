import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  gateSignIn, sessionSwitchAllowed, signInRules, type SignInRules,
} from "../../src/shell/sign-in-policy";
import { WEB_ROOT, filesUnder } from "../helpers/files";
import { FEATURE_OFF, mirrorFeatures } from "../../src/feature-switch/mirror";

const OPEN: SignInRules = { lock: false, breakGlassId: null,
  codeStep: false };
const LOCKED: SignInRules = { lock: true, breakGlassId: "p-break",
  codeStep: false };
const CODE: SignInRules = { lock: false, breakGlassId: null,
  codeStep: true };
const BOTH: SignInRules = { lock: true, breakGlassId: "p-break",
  codeStep: true };

describe("the sign-in gate with every switch off", () => {
  it("lets every method straight through, as before", () => {
    for (const m of ["face", "uae-pass", "sso", "switch"] as const) {
      expect(gateSignIn(OPEN, m, "p-any", false))
        .toEqual({ kind: "signed-in" });
    }
  });
});

describe("single sign-on required: the lock", () => {
  it("refuses face sign-in", () => {
    expect(gateSignIn(LOCKED, "face", "p-other", false))
      .toEqual({ kind: "refused", reason: "sso-required" });
  });

  it("refuses UAE Pass", () => {
    expect(gateSignIn(LOCKED, "uae-pass", "p-other", false))
      .toEqual({ kind: "refused", reason: "sso-required" });
  });

  it("refuses the in-session switch", () => {
    expect(gateSignIn(LOCKED, "switch", "p-other", false))
      .toEqual({ kind: "refused", reason: "sso-required" });
  });

  it("lets the company sign-in complete", () => {
    expect(gateSignIn(LOCKED, "sso", "p-other", false))
      .toEqual({ kind: "signed-in" });
  });

  it("lets only the break-glass account in without the provider", () => {
    expect(gateSignIn(LOCKED, "face", "p-break", false))
      .toEqual({ kind: "signed-in" });
  });

  it("needs the single sign-on switch as well as the company's setting", () => {
    const setting = { on: true, require: true, breakGlassId: null,
      issuer: "https://login.zarqan-demo.example", clientRef: "sso/client-id",
      claim: "email" as const, domains: [] };
    mirrorFeatures({ ...FEATURE_OFF, sso: false } as never);
    expect(signInRules(setting, undefined).lock).toBe(false);
    mirrorFeatures({ ...FEATURE_OFF, sso: true } as never);
    expect(signInRules(setting, undefined).lock).toBe(true);
    mirrorFeatures(FEATURE_OFF);
  });
});

describe("the mobile-code step", () => {
  it("stops face, UAE Pass and company sign-in at the code step", () => {
    for (const m of ["face", "uae-pass", "sso"] as const) {
      expect(gateSignIn(CODE, m, "p-any", false))
        .toEqual({ kind: "code-step" });
    }
  });

  it("completes once the step is passed, for every method", () => {
    for (const m of ["face", "uae-pass", "sso"] as const) {
      expect(gateSignIn(CODE, m, "p-any", true))
        .toEqual({ kind: "signed-in" });
    }
  });

  it("the lock is checked before the code step, so no code is sent", () => {
    expect(gateSignIn(BOTH, "uae-pass", "p-other", false))
      .toEqual({ kind: "refused", reason: "sso-required" });
    expect(gateSignIn(BOTH, "sso", "p-other", false))
      .toEqual({ kind: "code-step" });
  });
});

describe("the in-session switch", () => {
  it("is allowed only with no lock and no code step", () => {
    expect(sessionSwitchAllowed(OPEN)).toBe(true);
    expect(sessionSwitchAllowed(LOCKED)).toBe(false);
    expect(sessionSwitchAllowed(CODE)).toBe(false);
    expect(sessionSwitchAllowed(BOTH)).toBe(false);
  });
});

describe("one module signs people in", () => {
  // The store's sign-in is `signIn` (demo/actions.ts useSignIn). Only the
  // gate may call it: every other sign-in method goes through the gate.
  const ALLOWED = new Set(["src/demo/actions.ts", "src/shell/sign-in-gate.ts"]);
  const sources = () => filesUnder("src", [".ts", ".tsx"]).map((file) => ({
    file, text: readFileSync(join(WEB_ROOT, file), "utf8") }));

  it("no file calls the store's sign-in except the gate", () => {
    const calls = /\buseSignIn\s*\(|\bsignIn\s*\(/;
    const hits = sources().filter(({ text }) => calls.test(text))
      .map(({ file }) => file).filter((file) => !ALLOWED.has(file));
    expect(hits).toEqual([]);
  });

  it("the gate is the one module that imports the store's sign-in", () => {
    const imports = sources().filter(({ text }) => /\buseSignIn\b/.test(text))
      .map(({ file }) => file).sort();
    expect(imports).toEqual(["src/demo/actions.ts",
      "src/shell/sign-in-gate.ts"]);
  });
});
