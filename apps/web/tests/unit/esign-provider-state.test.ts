import { describe, expect, it } from "vitest";
import type { AuditCtx } from "../../src/kernel/define";
import { epAudit } from "../../src/esign-provider/audit";
import { AREAS } from "../../src/esign-provider/areas";
import {
  changedOf,
  latestSend,
  outForSignature,
  sendsOf,
  settingOf,
  signedOf,
  stateOf,
} from "../../src/esign-provider/model";
import { whyNot } from "../../src/esign-provider/rules";
import {
  clockAt,
  EP_INITIAL,
  reduceEsignProvider,
  type EpAction,
  type EpDraft,
  type EpSlice,
} from "../../src/esign-provider/state";

const signers = [
  { order: 1, name: "Layla Haddad", role: "HR manager" },
  { order: 2, name: "Omar Al Mansouri", role: "General manager" },
];
const by = "emp-001";
const on = "2026-12-01";

const act = (event: EpDraft): EpAction => ({ type: "esign-provider-log",
  event });
const setting = (enabled: boolean): EpAction => act({ kind: "setting",
  enabled, by, on });
const send = (choice: "provider" | "built-in", signed = signers,
  docId = "doc-1"): EpAction => act({ kind: "send", docId,
  title: "Warning letter", text: "Body text.", signers: signed, choice,
  by, on });
const read = (envelopeId: string): EpAction => act({ kind: "read",
  envelopeId, by, on });
const run = (s: EpSlice, a: EpAction): EpSlice => reduceEsignProvider(s, a);

describe("the switch", () => {
  it("is off by default and a change is one setting entry", () => {
    expect(settingOf(EP_INITIAL.epLog).enabled).toBe(false);
    const on1 = run(EP_INITIAL, setting(true));
    expect(settingOf(on1.epLog).enabled).toBe(true);
    expect(on1.epLog).toHaveLength(1);
  });

  it("refuses the same setting again, so nothing is written", () => {
    const s1 = run(EP_INITIAL, setting(false));
    expect(s1).toBe(EP_INITIAL);
    expect(whyNot(EP_INITIAL.epLog, { kind: "setting", enabled: false,
      by, on })).toBe("NO_CHANGE");
  });
});

describe("the fallback, through the log", () => {
  it("keeps a send in the built-in way when the switch is off", () => {
    const s = run(EP_INITIAL, send("provider"));
    const last = latestSend(s.epLog, "doc-1");
    expect(last?.route).toBe("built-in");
    expect(last?.reason).toBe("switched-off");
    expect(last?.envelope).toBeNull();
  });

  it("sends to the provider when the switch is on, with an envelope", () => {
    const s = run(run(EP_INITIAL, setting(true)), send("provider"));
    const last = latestSend(s.epLog, "doc-1");
    expect(last?.route).toBe("provider");
    expect(last?.envelope?.envelopeId).toBe("DEMO-ENV-0002");
    expect(last?.envelope?.signers).toHaveLength(2);
  });

  it("keeps a document the person chose for built-in signing", () => {
    const s = run(run(EP_INITIAL, setting(true)), send("built-in"));
    expect(latestSend(s.epLog, "doc-1")?.reason).toBe("chosen");
  });

  it("falls back with the send's own code when the send fails", () => {
    const s = run(run(EP_INITIAL, setting(true)), send("provider", []));
    const last = latestSend(s.epLog, "doc-1");
    expect(last?.route).toBe("built-in");
    expect(last?.reason).toBe("send-failed");
    expect(last?.sendCode).toBe("NO_SIGNERS");
  });
});

describe("status reads and the signed record", () => {
  it("moves sent, viewed, signed, then stays signed and refuses more", () => {
    let s = run(run(EP_INITIAL, setting(true)), send("provider"));
    const id = latestSend(s.epLog, "doc-1")?.envelope?.envelopeId ?? "";
    expect(stateOf(s.epLog, id)).toBe("sent");
    s = run(s, read(id));
    expect(stateOf(s.epLog, id)).toBe("viewed");
    s = run(s, read(id));
    expect(stateOf(s.epLog, id)).toBe("signed");
    const rec = signedOf(s.epLog, id);
    expect(rec?.certificate.kind).toBe("record");
    expect(rec?.certificate.signers).toHaveLength(2);
    expect(rec?.file.text).toContain("Body text.");
    expect(whyNot(s.epLog, { kind: "read", envelopeId: id, by, on }))
      .toBe("ALREADY_SIGNED");
    expect(run(s, read(id))).toBe(s);
  });

  it("refuses a read for an envelope that does not exist", () => {
    expect(run(EP_INITIAL, read("DEMO-ENV-9999"))).toBe(EP_INITIAL);
  });

  it("counts documents out for signature until they are signed", () => {
    let s = run(run(EP_INITIAL, setting(true)), send("provider"));
    expect(outForSignature(s.epLog)).toEqual(["doc-1"]);
    const id = latestSend(s.epLog, "doc-1")?.envelope?.envelopeId ?? "";
    s = run(run(s, read(id)), read(id));
    expect(outForSignature(s.epLog)).toEqual([]);
  });
});

describe("append only", () => {
  it("keeps the earlier send when a newer one supersedes it", () => {
    let s = run(run(EP_INITIAL, setting(true)), send("provider"));
    s = run(s, send("provider"));
    expect(sendsOf(s.epLog, "doc-1")).toHaveLength(2);
    expect(latestSend(s.epLog, "doc-1")?.envelope?.envelopeId)
      .toBe("DEMO-ENV-0003");
    expect(s.epLog.map((e) => e.seq)).toEqual([1, 2, 3]);
  });

  it("uses the demo clock, three minutes apart, and no real one", () => {
    expect(clockAt(1)).toBe("09:30");
    expect(clockAt(2)).toBe("09:33");
    const s = run(EP_INITIAL, setting(true));
    expect(s.epLog[0]?.time).toBe("09:30");
    expect(changedOf(s.epLog, "DEMO-ENV-0001")).toBeNull();
  });
});

describe("the audit line and the nav areas", () => {
  const ctx = (s: EpSlice): AuditCtx => ({
    s: s as unknown as AuditCtx["s"], who: "Layla Haddad",
    d: {} as AuditCtx["d"],
    make: (action, area, subject, summary) => ({ action, area, subject,
      summary, actorId: by, on }) });

  it("names the route for a provider send and for a built-in one", () => {
    const line = epAudit(send("provider"), ctx(EP_INITIAL));
    expect(line?.action).toBe("people.esign-provider-built-in");
    expect(line?.summary).toContain("switched off");
    const on1 = run(EP_INITIAL, setting(true));
    const sent = epAudit(send("provider"), ctx(on1));
    expect(sent?.action).toBe("people.esign-provider-sent");
    expect(sent?.summary).toContain("DEMO-ENV-0002");
  });

  it("has unique area ids, all in the esign-provider section", () => {
    const ids = AREAS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of AREAS) {
      expect(a.status).toBe("live");
      expect(typeof a.route === "object" && a.route.section)
        .toBe("esign-provider");
    }
  });
});
