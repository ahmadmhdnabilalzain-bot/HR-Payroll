import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FIN_OFF } from "../../src/finswitch/mirror";
import { FIN_SWITCH_INITIAL } from "../../src/finswitch/state";
import { einvxAudit } from "../../src/einvx/audit";
import {
  EINVX_INITIAL,
  reduceEinvx,
  type EinvxAction,
  type EinvxSlice,
} from "../../src/einvx/state";
import { rowStatus, storeFrom } from "../../src/einvx/outbox";
import { WORDS } from "../../src/einvx/words";
import { OUTBOX } from "../../src/einvx/sample";
import type { Role } from "../../src/demo/state";

const AT = "2026-12-01";

type Kept = EinvxSlice & typeof FIN_SWITCH_INITIAL;

function start(on = true): Kept {
  return { ...EINVX_INITIAL, ...FIN_SWITCH_INITIAL,
    finOn: { ...FIN_OFF, einvx: on } };
}

const hr: { by: string; role: Role; at: string } = {
  by: "emp-001", role: "hr", at: AT,
};

function send(s: Kept, number: string, who = hr): Kept {
  return reduceEinvx(s, { type: "einvx-send", number, ...who });
}
function resend(s: Kept, number: string, who = hr): Kept {
  return reduceEinvx(s, { type: "einvx-resend", number, ...who });
}
function refOfNumber(s: Kept, number: string): string {
  const ref = s.einvxSent[number];
  if (ref === undefined) throw new Error(`${number} not sent`);
  return ref;
}
function check(s: Kept, ref: string, who = hr): Kept {
  return reduceEinvx(s, { type: "einvx-recheck", ref, ...who });
}

describe("switch and roles", () => {
  it("a switched-off exchange changes nothing, so no audit line", () => {
    const s = start(false);
    expect(send(s, "INV-0002")).toBe(s);
    expect(s.einvxLog).toEqual([]);
    expect(s.einvxSeq).toBe(0);
  });

  it("refuses employee, manager and IT, state unchanged", () => {
    const s = start();
    for (const role of ["employee", "manager", "it"] as const) {
      expect(send(s, "INV-0002", { ...hr, role })).toBe(s);
      expect(check(s, "DP-0001", { ...hr, role })).toBe(s);
    }
  });

  it("lets the General manager send too", () => {
    const s = send(start(), "INV-0002", { ...hr, role: "gm", by: "emp-002" });
    expect(s.einvxSent["INV-0002"]).toBe("DP-0001");
    expect(s.einvxLog.at(-1)?.by).toBe("emp-002");
  });
});

describe("send", () => {
  it("queues an even invoice, with the ref and a logged send", () => {
    const s = send(start(), "INV-0002");
    expect(s.einvxSent["INV-0002"]).toBe("DP-0001");
    expect(s.einvxLog.at(-1)).toMatchObject({ kind: "send",
      outcome: "queued", ref: "DP-0001", invoiceNumber: "INV-0002",
      by: "emp-001", at: AT });
  });

  it("refuses a duplicate send and logs only a refusal", () => {
    const once = send(start(), "INV-0002");
    const twice = send(once, "INV-0002");
    expect(twice.einvxSeq).toBe(once.einvxSeq);
    expect(twice.einvxLog.length).toBe(once.einvxLog.length + 1);
    expect(twice.einvxLog.at(-1)).toMatchObject({ kind: "refusal",
      outcome: "duplicate", reasons: ["already-sent"] });
  });

  it("refuses an invoice with no buyer tax number (not-ready)", () => {
    const s = send(start(), "INV-0003");
    expect(s.einvxSent["INV-0003"]).toBeUndefined();
    expect(s.einvxLog.at(-1)).toMatchObject({ kind: "refusal",
      outcome: "not-ready", reasons: ["buyer-trn-missing"] });
  });

  it("refuses an unknown invoice number without changing anything", () => {
    const s = start();
    expect(send(s, "INV-9999")).toBe(s);
  });
});

describe("status and resend", () => {
  it("an odd invoice is rejected on the first check, with reason", () => {
    const s = send(start(), "INV-0001");
    const ref = refOfNumber(s, "INV-0001");
    const r = check(s, ref);
    expect(r.einvxRefs[ref]?.last).toEqual({ state: "rejected",
      reasons: ["buyer-trn-format"] });
    expect(r.einvxLog.at(-1)).toMatchObject({ kind: "retry",
      outcome: "rejected" });
  });

  it("a rejected invoice can be sent again under a new ref", () => {
    const sent = send(start(), "INV-0001");
    const rejected = check(sent, refOfNumber(sent, "INV-0001"));
    const again = resend(rejected, "INV-0001");
    expect(again.einvxSent["INV-0001"]).toBe("DP-0002");
    expect(again.einvxSeq).toBe(2);
    expect(again.einvxLog.at(-1)).toMatchObject({ kind: "resend",
      outcome: "queued", ref: "DP-0002", invoiceNumber: "INV-0001" });
    expect(again.einvxRefs["DP-0001"]?.last.state).toBe("rejected");
  });

  it("a sent invoice cannot be sent again", () => {
    const sent = send(start(), "INV-0002");
    const r = resend(sent, "INV-0002");
    expect(r.einvxSent["INV-0002"]).toBe("DP-0001");
    expect(r.einvxSeq).toBe(1);
    expect(r.einvxLog.at(-1)).toMatchObject({ kind: "refusal",
      outcome: "not-rejected", reasons: ["not-rejected"] });
  });

  it("an accepted invoice cannot be sent again", () => {
    let s = send(start(), "INV-0002");
    const ref = refOfNumber(s, "INV-0002");
    s = check(s, ref);
    s = check(s, ref);
    expect(s.einvxRefs[ref]?.last.state).toBe("accepted-for-exchange");
    expect(resend(s, "INV-0002").einvxSeq).toBe(1);
  });

  it("an invoice never sent cannot be resent (refusal logged only)", () => {
    const s = start();
    const r = resend(s, "INV-0001");
    expect(r.einvxSent).toEqual({});
    expect(r.einvxSeq).toBe(0);
    expect(r.einvxLog.at(-1)).toMatchObject({ kind: "refusal",
      reasons: ["not-sent"] });
  });
});

describe("the list's statuses", () => {
  it("walks prepared, sent, accepted, and reads rejected with reason", () => {
    const even = OUTBOX.find((x) => x.number === "INV-0004")!;
    let s = start();
    expect(rowStatus(even, s)).toMatchObject({ kind: "prepared" });
    s = send(s, "INV-0004");
    expect(rowStatus(even, s)).toEqual({ kind: "sent" });
    s = check(s, refOfNumber(s, "INV-0004"));
    s = check(s, refOfNumber(s, "INV-0004"));
    expect(rowStatus(even, s)).toEqual({ kind: "accepted" });
    const odd = OUTBOX.find((x) => x.number === "INV-0001")!;
    let t = send(start(), "INV-0001");
    t = check(t, refOfNumber(t, "INV-0001"));
    expect(rowStatus(odd, t)).toEqual({ kind: "rejected",
      reasons: ["buyer-trn-format"] });
  });

  it("a prepared invoice shows what stops it being sent", () => {
    const noTrn = OUTBOX.find((x) => x.number === "INV-0003")!;
    expect(rowStatus(noTrn, start())).toEqual({ kind: "prepared",
      reasons: ["buyer-trn-missing"] });
  });

  it("lists the invoices in a fixed order, with whole-fils totals", () => {
    expect(OUTBOX.map((x) => x.number)).toEqual(["INV-0001", "INV-0002",
      "INV-0003", "INV-0004"]);
    for (const inv of OUTBOX) {
      for (const l of inv.lines) {
        expect(Number.isSafeInteger(l.net)).toBe(true);
        expect(l.vat === null || Number.isSafeInteger(l.vat)).toBe(true);
      }
    }
  });
});

describe("message log", () => {
  it("only ever gets longer: earlier entries are unchanged", () => {
    const a = send(start(), "INV-0002");
    const snapshot = JSON.stringify(a.einvxLog);
    const b = send(a, "INV-0002");
    const c = resend(b, "INV-0001");
    expect(JSON.stringify(b.einvxLog.slice(0, a.einvxLog.length)))
      .toBe(snapshot);
    expect(c.einvxLog.length).toBeGreaterThan(b.einvxLog.length);
    expect(Object.isFrozen(c.einvxLog.at(-1))).toBe(true);
  });

  it("every event names who asked for it", () => {
    const s = send(start(), "INV-0002", { ...hr, by: "emp-009" });
    expect(s.einvxLog.every((e) => e.by === "emp-009")).toBe(true);
  });

  it("the store rebuilt from the slice matches the slice", () => {
    const s = check(send(start(), "INV-0001"), "DP-0001");
    const store = storeFrom(s, true);
    expect(store.seq).toBe(s.einvxSeq);
    expect(Object.fromEntries(store.sent)).toEqual(s.einvxSent);
    expect(store.log.length).toBe(s.einvxLog.length);
  });
});

describe("audit", () => {
  const ctx = (s: Kept, who = "Sample HR") => ({ s, d: {} as never,
    who, make: (action: string, area: "setup", subject: unknown,
      summary: string) => ({ action, area, subject, summary }) as never });

  it("writes one line for a send that changed the state", () => {
    const s = start();
    const a: EinvxAction = { type: "einvx-send", number: "INV-0002",
      ...hr };
    const line = einvxAudit(a, ctx(s) as never) as unknown as
      { action: string; summary: string };
    expect(line.action).toBe("setup.einvx-send");
    expect(line.summary).toContain("Sample HR");
    expect(line.summary).toContain("INV-0002");
  });

  it("writes no line for a refused role or a switched-off exchange", () => {
    const a: EinvxAction = { type: "einvx-send", number: "INV-0002",
      ...hr, role: "it" };
    expect(einvxAudit(a, ctx(start()) as never)).toBeNull();
    const off: EinvxAction = { type: "einvx-send", number: "INV-0002",
      ...hr };
    expect(einvxAudit(off, ctx(start(false)) as never)).toBeNull();
  });
});

describe("words and source", () => {
  const forbidden = /approv|certified|compliant|accredited|accepted by the/i;

  it("no English or Arabic string says approve, approval or the like", () => {
    for (const [key, [en, ar]] of Object.entries(WORDS)) {
      expect(forbidden.test(en), `${key} en`).toBe(false);
      expect(/approv/i.test(ar), `${key} ar`).toBe(false);
    }
  });

  it("the new words have a real Arabic line, not the English", () => {
    for (const [key, [en, ar]] of Object.entries(WORDS)) {
      expect(ar, key).toMatch(/[؀-ۿ]/);
      expect(ar, key).not.toBe(en);
    }
  });

  it("the module never reads a clock", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const dir = join(here, "..", "..", "src", "einvx");
    for (const f of readdirSync(dir)) {
      const text = readFileSync(join(dir, f), "utf8");
      expect(text, f).not.toMatch(/new Date\(|Date\.now\(/);
    }
  });
});
