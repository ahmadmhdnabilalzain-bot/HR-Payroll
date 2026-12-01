import { describe, expect, it } from "vitest";
import type { AuditCtx } from "../../src/kernel/define";
import { epAudit } from "../../src/esign-provider/audit";
import { AREAS } from "../../src/esign-provider/areas";
import {
  changedOf,
  latestSend,
  outForSignature,
  sendsOf,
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
  type EpState,
} from "../../src/esign-provider/state";
import { FEATURE_OFF } from "../../src/feature-switch/mirror";

const signers = [
  { order: 1, name: "Layla Haddad", role: "HR manager" },
  { order: 2, name: "Omar Al Mansouri", role: "General manager" },
];
const by = "emp-001";
const on = "2026-12-01";

/** The state with the feature switch set, as the feature switch holds it. */
const switched = (isOn: boolean): EpState => ({ ...EP_INITIAL,
  featureOn: { ...FEATURE_OFF, "esign-provider": isOn } });
const OFF = switched(false);
const ON = switched(true);

const act = (event: EpDraft): EpAction => ({ type: "esign-provider-log",
  event });
const send = (choice: "provider" | "built-in", signed = signers,
  docId = "doc-1"): EpAction => act({ kind: "send", docId,
  title: "Warning letter", text: "Body text.", signers: signed, choice,
  by, on });
const read = (envelopeId: string): EpAction => act({ kind: "read",
  envelopeId, by, on });
const run = (s: EpState, a: EpAction): EpState => reduceEsignProvider(s, a);

describe("the switch is the feature switch, read from featureOn", () => {
  it("is off by default in the shared feature switch", () => {
    expect(FEATURE_OFF["esign-provider"]).toBe(false);
    expect(OFF.featureOn["esign-provider"]).toBe(false);
  });

  it("is never written to this log: only sends and reads are entries", () => {
    const s = run(ON, send("provider"));
    expect(s.epLog.map((e) => e.kind)).toEqual(["send"]);
    expect(s.featureOn["esign-provider"]).toBe(true);
  });

  it("off keeps a send built-in; on sends it to the provider", () => {
    const off = latestSend(run(OFF, send("provider")).epLog, "doc-1");
    expect(off?.route).toBe("built-in");
    expect(off?.reason).toBe("switched-off");
    expect(off?.envelope).toBeNull();
    const onSend = latestSend(run(ON, send("provider")).epLog, "doc-1");
    expect(onSend?.route).toBe("provider");
  });

  it("refuses a send with no document, and writes nothing", () => {
    const draft: EpDraft = { kind: "send", docId: "", title: "Letter",
      text: "", signers, choice: "provider", by, on };
    expect(whyNot(ON.epLog, draft)).toBe("NO_DOC");
    expect(run(ON, act(draft))).toBe(ON);
  });
});

describe("the fallback, through the log", () => {
  it("keeps a send in the built-in way when the switch is off", () => {
    const s = run(OFF, send("provider"));
    const last = latestSend(s.epLog, "doc-1");
    expect(last?.route).toBe("built-in");
    expect(last?.reason).toBe("switched-off");
    expect(last?.envelope).toBeNull();
  });

  it("sends to the provider when the switch is on, with an envelope", () => {
    const s = run(ON, send("provider"));
    const last = latestSend(s.epLog, "doc-1");
    expect(last?.route).toBe("provider");
    expect(last?.envelope?.envelopeId).toBe("DEMO-ENV-0001");
    expect(last?.envelope?.signers).toHaveLength(2);
  });

  it("keeps a document the person chose for built-in signing", () => {
    const s = run(ON, send("built-in"));
    expect(latestSend(s.epLog, "doc-1")?.reason).toBe("chosen");
  });

  it("falls back with the send's own code when the send fails", () => {
    const s = run(ON, send("provider", []));
    const last = latestSend(s.epLog, "doc-1");
    expect(last?.route).toBe("built-in");
    expect(last?.reason).toBe("send-failed");
    expect(last?.sendCode).toBe("NO_SIGNERS");
  });
});

describe("status reads and the signed record", () => {
  it("moves sent, viewed, signed, then stays signed and refuses more", () => {
    let s = run(ON, send("provider"));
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
    expect(run(OFF, read("DEMO-ENV-9999"))).toBe(OFF);
  });

  it("counts documents out for signature until they are signed", () => {
    let s = run(ON, send("provider"));
    expect(outForSignature(s.epLog)).toEqual(["doc-1"]);
    const id = latestSend(s.epLog, "doc-1")?.envelope?.envelopeId ?? "";
    s = run(run(s, read(id)), read(id));
    expect(outForSignature(s.epLog)).toEqual([]);
  });
});

describe("append only", () => {
  it("keeps the earlier send when a newer one supersedes it", () => {
    let s = run(ON, send("provider"));
    s = run(s, send("provider"));
    expect(sendsOf(s.epLog, "doc-1")).toHaveLength(2);
    expect(latestSend(s.epLog, "doc-1")?.envelope?.envelopeId)
      .toBe("DEMO-ENV-0002");
    expect(s.epLog.map((e) => e.seq)).toEqual([1, 2]);
  });

  it("uses the demo clock, three minutes apart, and no real one", () => {
    expect(clockAt(1)).toBe("09:30");
    expect(clockAt(2)).toBe("09:33");
    const s = run(ON, send("provider"));
    expect(s.epLog[0]?.time).toBe("09:30");
    expect(changedOf(s.epLog, "DEMO-ENV-0001")).toEqual({ on, time: "09:30" });
  });
});

describe("the audit line and the nav areas", () => {
  const ctx = (s: EpState): AuditCtx => ({
    s: s as unknown as AuditCtx["s"], who: "Layla Haddad",
    d: {} as AuditCtx["d"],
    make: (action, area, subject, summary) => ({ action, area, subject,
      summary, actorId: by, on }) });

  it("names the route for a provider send and for a built-in one", () => {
    const line = epAudit(send("provider"), ctx(OFF));
    expect(line?.action).toBe("people.esign-provider-built-in");
    expect(line?.summary).toContain("switched off");
    const sent = epAudit(send("provider"), ctx(ON));
    expect(sent?.action).toBe("people.esign-provider-sent");
    expect(sent?.summary).toContain("DEMO-ENV-0001");
  });

  it("writes no on or off line: that is the feature switch's", () => {
    const actions = [send("provider"), send("built-in")]
      .map((a) => epAudit(a, ctx(OFF))?.action ?? "");
    expect(actions).toEqual(["people.esign-provider-built-in",
      "people.esign-provider-built-in"]);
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
