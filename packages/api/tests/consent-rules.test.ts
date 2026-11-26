import { ConsentUpdate } from "@payroll/contract";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  admissionBlocked,
  canStartRecording,
  currentConsent,
  missingFor,
  type ConsentRow,
} from "../src/meetings/consent-rules";

const row = (user_id: string, purpose: ConsentRow["purpose"],
  action: ConsentRow["action"]): ConsentRow => ({ user_id, purpose, action });

describe("consent rules", () => {
  it("the latest row wins; no row is no", () => {
    const c = currentConsent([row("a", "record", "granted"),
      row("a", "record", "withdrawn"), row("b", "record", "granted")]);
    expect(c.get("a")?.record).toBe(false);
    expect(c.get("b")?.record).toBe(true);
    expect(missingFor("record", ["a", "b", "z"], c)).toEqual(["a", "z"]);
  });
  it("mode off, one missing, everyone agrees", () => {
    const c = currentConsent([row("a", "record", "granted")]);
    expect(canStartRecording({ mode: "off", admittedUserIds: ["a"],
      consent: c })).toMatchObject({ ok: false,
      code: "RECORDING_MODE_OFF" });
    const one = canStartRecording({ mode: "with-consent",
      admittedUserIds: ["a", "b"], consent: c });
    expect(one).toEqual({ ok: false, code: "RECORDING_CONSENT_MISSING",
      missing: ["b"] });
    expect(canStartRecording({ mode: "with-consent",
      admittedUserIds: ["a"], consent: c })).toEqual({ ok: true });
  });
  it("admission is blocked only while recording without consent", () => {
    const none = { record: false, transcribe: false, summarise: false };
    expect(admissionBlocked({ recordingActive: true, userConsent: none }))
      .toBe(true);
    expect(admissionBlocked({ recordingActive: false, userConsent: none }))
      .toBe(false);
    expect(admissionBlocked({ recordingActive: true,
      userConsent: { ...none, record: true } })).toBe(false);
  });
  it("later purposes need the earlier ones", () => {
    const r = ConsentUpdate.safeParse({ noticeVersion: "meetings-consent-v1",
      purposes: { record: true, transcribe: false, summarise: true } });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["purposes"]);
    expect(ConsentUpdate.safeParse({ noticeVersion: "x",
      purposes: { record: false, transcribe: true, summarise: false } })
      .success).toBe(false);
  });
  it("start is ok iff every admitted person has record", () => {
    const users = ["a", "b", "c", "d"];
    fc.assert(fc.property(fc.subarray(users), fc.subarray(users),
      (admitted, agreed) => {
        const c = currentConsent(agreed.map((u) =>
          row(u, "record", "granted")));
        const ok = canStartRecording({ mode: "with-consent",
          admittedUserIds: admitted, consent: c }).ok;
        expect(ok).toBe(admitted.every((u) => agreed.includes(u)));
      }));
  });
});
