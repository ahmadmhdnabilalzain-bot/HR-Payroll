import { describe, expect, it } from "vitest";
import { OMIT, decodeStory, encodeStory } from "../../src/demo/persist";
import type { DemoState } from "../../src/demo/state";
import { SSO_INITIAL } from "../../src/sso/state";
import {
  SIGNIN_CODE_INITIAL,
} from "../../src/setup/security/signin-code-state";
import { readWeb } from "../helpers/files";

const CODE = "482913";
const NONCE = "ab".repeat(16);

/** A story with a live mobile code and an SSO test in flight. */
function storyWithSecrets(): DemoState {
  const sso = { ...SSO_INITIAL.sso, flow: { nonce: NONCE, origin: "sign-in",
    account: "mapped", result: null } };
  const signInCode = { ...SIGNIN_CODE_INITIAL.signInCode,
    step: { ...SIGNIN_CODE_INITIAL.signInCode.step, phase: "sent",
      challengeId: "c-1", sentTo: "+971 50 *** 0123" },
    code: { challengeId: "c-1", code: CODE, attempts: 0, spent: false } };
  return { role: "hr", hideAmounts: false, ibans: {}, resolved: {},
    decided: {}, tasksDone: [], notesRead: [], sso, signInCode,
    uaePass: { links: [{ personId: "p-1", idHash: "c".repeat(64) }] } } as
    unknown as DemoState;
}

describe("a one-time code is never persisted", () => {
  it("leaves the code and its slice out of the kept story", () => {
    expect(OMIT).toContain("signInCode");
    const text = encodeStory(storyWithSecrets());
    expect(text).not.toContain(CODE);
    expect(text).not.toContain("signInCode");
    expect(text).not.toContain("challengeId");
  });

  it("keeps no SSO test state value either, but keeps the test log", () => {
    const text = encodeStory(storyWithSecrets());
    expect(text).not.toContain(NONCE);
    const kept = JSON.parse(text) as { sso: { flow: unknown; log: unknown[] } };
    expect(kept.sso.flow).toBeNull();
    expect(kept.sso.log).toEqual([]);
  });

  it("a copy that holds a code is not read back", () => {
    const text = encodeStory(storyWithSecrets());
    const forged = text.replace(/\}$/,
      `,"signInCode":{"step":{},"code":{"code":"${CODE}"}}}`);
    expect(decodeStory(forged, storyWithSecrets())).toBeNull();
  });

  it("a copy with an SSO test value in it is read back without it", () => {
    const text = encodeStory(storyWithSecrets());
    const forged = JSON.parse(text) as { sso: { flow: unknown } };
    forged.sso.flow = { nonce: NONCE, origin: "sign-in", account: null,
      result: null };
    const back = decodeStory(JSON.stringify(forged), storyWithSecrets());
    expect(back?.sso.flow).toBeNull();
  });

  it("the UAE Pass link keeps the hash only, never digits", () => {
    const text = encodeStory(storyWithSecrets());
    expect(text).toContain("idHash");
    expect(text).not.toMatch(/784\d{12}/);
  });
});

describe("the on-screen demo panel", () => {
  it("is shown only in the demo build, with its demo labels", () => {
    const src = readWeb("src/shell/SmsCodeStep.tsx");
    expect(src).toMatch(/const demo = isDemoBuild\(\);/);
    expect(src).toMatch(/st\.sentTo !== null && demo && \(/);
    expect(readWeb("src/i18n/en/secSignCode.ts"))
      .toContain('demoHead: "Demo SMS connector"');
  });
});
