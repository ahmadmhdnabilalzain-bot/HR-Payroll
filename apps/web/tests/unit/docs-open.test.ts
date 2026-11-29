import { DocumentOpenGrant } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import {
  mayAudit, mayOpen, mayReplace, mayReveal, mayShare, recipients,
  viewerOf, viewerFor,
} from "../../src/docs/access";
import { allDocs, mismatchId, resolveDoc } from "../../src/docs/catalogue";
import { docHref, docRefHref } from "../../src/docs/href";
import { isDocKind, KIND_LIST } from "../../src/docs/kinds";
import {
  ApiDocumentPort, DemoDocumentPort, numberFor, OPEN_TTL_MS, parseGrant,
} from "../../src/docs/port";
import { WATERMARK } from "../../src/docs/sample";
import { refHref } from "../../src/messages/model";
import { MONEY_MASK } from "../../src/ui/mask";

const src = buildDemoSource();
const d = src.at({});
const P = d.people.personas();
const ctx = (s: DemoState = INITIAL) => ({ d, s });

const as = (role: Role, readOnly = false): DemoState =>
  ({ ...INITIAL, role, readOnly });

/** A passport held by someone who is neither HR, the GM, nor IT. */
const feed = d.expiry.feed();
const passport = feed.find((r) => r.kind === "passport" &&
  r.employeeId === P.employeeId)!;
const teamPassport = feed.find((r) => r.kind === "passport" &&
  r.employeeId !== null && d.people.person(r.employeeId)?.approverId ===
    P.managerId && r.employeeId !== P.employeeId)!;
const otherPassport = feed.find((r) => r.kind === "passport" &&
  r.employeeId !== null && r.employeeId !== P.employeeId &&
  d.people.person(r.employeeId)?.approverId !== P.managerId)!;

const personOf = (r: Role): string => r === "gm" ? P.gmId
  : r === "it" ? P.itId : r === "manager" ? P.managerId : P.employeeId;

const doc = (id: string, kind = "passport" as const) =>
  resolveDoc(ctx(), kind, id)!;

describe("who may open what", () => {
  it("HR and the GM open everything, the chairman too (read only)", () => {
    for (const x of allDocs(ctx())) {
      expect(mayOpen(viewerOf(d, as("hr")), x)).toBe(true);
      expect(mayOpen(viewerOf(d, as("gm")), x)).toBe(true);
      expect(mayOpen(viewerOf(d, as("gm", true)), x)).toBe(true);
    }
  });

  it("an employee opens their own papers and no one else's", () => {
    const v = viewerOf(d, as("employee"));
    expect(mayOpen(v, doc(passport.id))).toBe(true);
    expect(mayOpen(v, doc(otherPassport.id))).toBe(false);
    expect(mayOpen(v, doc(teamPassport.id))).toBe(false);
  });

  it("an employee opens their own pay papers", () => {
    const v = viewerOf(d, as("employee"));
    const slip = resolveDoc(ctx(), "payslip", P.employeeId)!;
    const contract = resolveDoc(ctx(), "contract", P.employeeId)!;
    expect(mayOpen(v, slip)).toBe(true);
    expect(mayOpen(v, contract)).toBe(true);
  });

  it("a line manager opens the team's papers but not their pay", () => {
    const v = viewerOf(d, as("manager"));
    expect(mayOpen(v, doc(teamPassport.id))).toBe(true);
    expect(mayOpen(v, doc(otherPassport.id))).toBe(false);
    const team = teamPassport.employeeId!;
    expect(mayOpen(v, resolveDoc(ctx(), "payslip", team)!)).toBe(false);
    expect(mayOpen(v, resolveDoc(ctx(), "contract", team)!)).toBe(false);
    // Their own pay is theirs.
    expect(mayOpen(v, resolveDoc(ctx(), "payslip", P.managerId)!))
      .toBe(true);
  });

  it("IT opens IT files, policies and their own, no one else's", () => {
    const v = viewerOf(d, as("it"));
    for (const x of allDocs(ctx())) {
      const ok = x.cls === "policy" || (x.holderId === P.itId &&
        x.cls !== "company");
      expect(mayOpen(v, x), `${x.id} (${x.cls})`).toBe(ok);
    }
    const mine = allDocs(ctx()).filter((x) => x.holderId === P.itId &&
      x.cls !== "company");
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((x) => mayOpen(v, x))).toBe(true);
    const itFile = resolveDoc(ctx(), "it-file",
      `${P.itId}~Laptop return form`)!;
    expect(mayOpen(v, itFile)).toBe(true);
    expect(mayOpen(viewerOf(d, as("employee")), itFile)).toBe(false);
  });

  it("the holder shows their own number and adds a version, any role",
    () => {
      let seen = 0;
      for (const role of ["manager", "it", "gm"] as const) {
        const own = allDocs(ctx()).find((x) => x.kind === "passport" &&
          x.holderId === personOf(role));
        if (own === undefined) continue;
        seen += 1;
        const v = viewerOf(d, as(role));
        expect(mayReveal(v, own), role).toBe(true);
        expect(mayReplace(v, own), role).toBe(true);
      }
      expect(seen).toBeGreaterThan(0);
    });

  it("company licences are for HR and the GM only", () => {
    const lic = doc("lic-001", "trade-licence" as never);
    expect(lic.cls).toBe("company");
    expect(mayOpen(viewerOf(d, as("employee")), lic)).toBe(false);
    expect(mayOpen(viewerOf(d, as("manager")), lic)).toBe(false);
    expect(mayOpen(viewerOf(d, as("it")), lic)).toBe(false);
    expect(mayOpen(viewerOf(d, as("hr")), lic)).toBe(true);
  });

  it("the chairman reads only: no number, no new version, no share", () => {
    const chair = viewerOf(d, as("gm", true));
    const x = doc(passport.id);
    expect(mayOpen(chair, x)).toBe(true);
    expect(mayReveal(chair, x)).toBe(false);
    expect(mayReplace(chair, x)).toBe(false);
    expect(mayShare(chair, x)).toBe(false);
  });

  it("only HR (or the holder) shows a number; HR and the GM see opens",
    () => {
      const x = doc(passport.id);
      expect(mayReveal(viewerOf(d, as("hr")), x)).toBe(true);
      expect(mayReveal(viewerOf(d, as("employee")), x)).toBe(true);
      expect(mayReveal(viewerOf(d, as("gm")), x)).toBe(false);
      expect(mayReveal(viewerOf(d, as("manager")),
        doc(teamPassport.id))).toBe(false);
      expect(mayAudit(viewerOf(d, as("hr")))).toBe(true);
      expect(mayAudit(viewerOf(d, as("gm")))).toBe(true);
      expect(mayAudit(viewerOf(d, as("employee")))).toBe(false);
    });

  it("a share is offered only to people who may open it themselves",
    () => {
      const x = doc(passport.id);
      const list = recipients(d, viewerOf(d, as("employee")), x);
      const hr = list.find((r) => r.id === P.hrId)!;
      expect(hr.ok).toBe(true);
      expect(list.find((r) => r.id === P.itId)!.ok).toBe(false);
      expect(viewerFor(d, P.itId).role).toBe("it");
    });
});

describe("masking", () => {
  it("a sensitive number stays partly hidden until Show", () => {
    const x = doc(passport.id);
    expect(x.sensitive).toBe(true);
    expect(numberFor(x, false)).toBe(x.numberMasked);
    expect(numberFor(x, true)).toBe(x.number);
    expect(x.number).not.toBe(x.numberMasked);
    expect(x.number!.endsWith(x.numberMasked!.slice(-2))).toBe(true);
  });

  it("Hide amounts masks salary inside a contract and a payslip", async () => {
    const port = new DemoDocumentPort(() => ctx());
    const text = async (kind: "contract" | "payslip", hide: boolean) => {
      const r = await port.open({ kind, subject: P.employeeId,
        viewer: viewerOf(d, as("employee")), focus: null,
        showNumber: false, hideAmounts: hide, copyFor: null });
      if (!r.ok) throw new Error("denied");
      return r.grant.pages.map((x) => x.svg).join("\n");
    };
    for (const kind of ["contract", "payslip"] as const) {
      const shown = await text(kind, false);
      const hidden = await text(kind, true);
      expect(shown).toMatch(/AED \d/);
      expect(hidden).not.toMatch(/AED \d/);
      expect(hidden).toContain(MONEY_MASK);
    }
  });
});

describe("the port (open document by id)", () => {
  const ask = (role: Role, kind: "passport", subject: string,
    extra: { showNumber?: boolean; copyFor?: string | null } = {}) => ({
    kind, subject, viewer: viewerOf(d, as(role)), focus: null,
    showNumber: extra.showNumber ?? false, hideAmounts: false,
    copyFor: extra.copyFor ?? null });

  it("opens for HR with metadata and a short-lived address", async () => {
    const port = new DemoDocumentPort(() => ctx(), () => 1000);
    const r = await port.open(ask("hr", "passport", passport.id));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.grant.expiresAt).toBe(1000 + OPEN_TTL_MS);
    expect(OPEN_TTL_MS).toBeLessThanOrEqual(60_000);
    expect(r.grant.doc.title).toBe("Passport");
    expect(r.grant.pages).toHaveLength(2);
  });

  it("refuses IT and says only that it exists", async () => {
    const port = new DemoDocumentPort(() => ctx());
    const r = await port.open(ask("it", "passport", passport.id));
    expect(r).toEqual({ ok: false, reason: "denied", title: "Passport" });
  });

  it("reports an unknown document as missing", async () => {
    const port = new DemoDocumentPort(() => ctx());
    const r = await port.open(ask("hr", "passport", "nope"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("missing");
  });

  it("the watermark is on every page, in every copy", async () => {
    const port = new DemoDocumentPort(() => ctx());
    for (const copyFor of [null, "Copy for Someone, 27 October 2026"]) {
      const r = await port.open(ask("hr", "passport", passport.id,
        { showNumber: true, copyFor }));
      if (!r.ok) throw new Error("denied");
      for (const p of r.grant.pages) {
        expect(p.svg).toContain(WATERMARK);
        expect(p.svg).toContain("Not a scan and not an official " +
          "document");
        if (copyFor !== null) expect(p.svg).toContain(copyFor);
      }
    }
  });

  it("every seeded document draws, with the mark on every page", () => {
    const port = new DemoDocumentPort(() => ctx());
    const all = allDocs(ctx());
    expect(all.length).toBeGreaterThan(100);
    const kinds = new Set(all.map((x) => x.kind));
    for (const k of ["passport", "residence-visa", "emirates-id",
      "labour-card", "medical-insurance", "trade-licence", "contract",
      "payslip", "letter", "esign", "gov-letter", "policy"]) {
      expect(kinds.has(k as never), k).toBe(true);
    }
    return Promise.all(all.map(async (x) => {
      const r = await port.open({ kind: x.kind, subject: x.subject,
        viewer: viewerOf(d, as("hr")), focus: null, showNumber: false,
        hideAmounts: false, copyFor: null });
      expect(r.ok, x.id).toBe(true);
      if (r.ok) {
        expect(r.grant.pages).toHaveLength(x.pages);
        for (const p of r.grant.pages) expect(p.svg).toContain(WATERMARK);
      }
    }));
  });

  it("no sample looks real: no emblem, a machine line that is not one",
    async () => {
      const port = new DemoDocumentPort(() => ctx());
      const r = await port.open(ask("hr", "passport", passport.id));
      if (!r.ok) throw new Error("denied");
      const svg = r.grant.pages.map((p) => p.svg).join("");
      expect(svg).toContain("(FICTIONAL)");
      expect(svg).toContain("Not a valid machine-readable zone");
      expect(svg).not.toMatch(/<image\b/);
    });

  it("the real adapter reads the signed grant the route answers with",
    async () => {
      const wire = { documentId: "00000000-0000-4000-8000-000000000701",
        versionId: "00000000-0000-4000-8000-000000000702",
        url: "https://files.example/x?sig=1",
        expiresAt: "2026-10-27T09:01:00.000Z", mime: "image/png",
        name: "passport.png", size: 10, sha256: "a".repeat(64),
        allow: { download: true, original: false, showNumber: false,
          replace: false } };
      // The wire shape is the contract's, and the adapter reads it.
      expect(DocumentOpenGrant.safeParse(wire).success).toBe(true);
      expect(parseGrant(wire).url).toBe(wire.url);
      expect(() => parseGrant({ ...wire, url: "" })).toThrow();
      const calls: string[] = [];
      const api = new ApiDocumentPort((path) => {
        calls.push(path);
        return Promise.resolve({ status: 200, body: wire });
      }, () => doc(passport.id));
      const r = await api.open(ask("hr", "passport", passport.id));
      expect(r.ok).toBe(true);
      expect(calls[0]).toContain("/open");
      const no = new ApiDocumentPort(() => Promise.resolve({ status: 403,
        body: null }), () => doc(passport.id));
      expect((await no.open(ask("it", "passport", passport.id))).ok)
        .toBe(false);
    });
});

describe("the audit trail", () => {
  function run(s: DemoState, a: Action): DemoState {
    const next = reduce(s, a);
    const e = next === s ? null : auditFor(a, s, d);
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }
  const id = `passport/${passport.id}`;

  it("an open writes 'X opened passport of Y'", () => {
    const s = run(as("hr"), { type: "doc", op: { op: "open", open: {
      docId: id, by: P.hrId, role: "hr", on: d.expiry.asOf,
      refused: false } } });
    const e = s.auditAdded.at(-1)!;
    expect(e.action).toBe("people.document-opened");
    expect(e.actorId).toBe(P.hrId);
    expect(e.summary).toBe(`${d.employee(P.hrId).name.en} opened ` +
      `passport of ${d.employee(passport.employeeId!).name.en}.`);
    expect(s.docOpens).toHaveLength(1);
  });

  it("a refusal is written too, and shows IT was not given it", () => {
    const s = run(as("it"), { type: "doc", op: { op: "open", open: {
      docId: id, by: P.itId, role: "it", on: d.expiry.asOf,
      refused: true } } });
    const e = s.auditAdded.at(-1)!;
    expect(e.action).toBe("people.document-refused");
    expect(e.summary).toContain("not shown to them");
  });

  it("the chairman is named, not the General manager's seat", () => {
    const s = run(as("gm", true), { type: "doc", op: { op: "open", open: {
      docId: id, by: P.gmId, role: "gm", on: d.expiry.asOf,
      refused: false, chairman: true } } });
    const e = s.auditAdded.at(-1)!;
    expect(e.summary).toContain("Dr. Sultan Al Owais opened passport of");
    expect(e.summary).not.toContain(d.employee(P.gmId).name.en);
    expect(s.docOpens.at(-1)!.chairman).toBe(true);
  });

  it("showing a number is logged without the number", () => {
    const x = doc(passport.id);
    const s = run(as("hr"), { type: "doc", op: { op: "show",
      key: `${P.hrId}|${id}`, docId: id, by: P.hrId,
      on: d.expiry.asOf } });
    const e = s.auditAdded.at(-1)!;
    expect(e.action).toBe("people.document-number-shown");
    expect(e.summary).not.toContain(x.number!);
    expect(s.docShown).toContain(`${P.hrId}|${id}`);
    expect(run(s, { type: "doc", op: { op: "hide",
      key: `${P.hrId}|${id}` } }).docShown).toEqual([]);
  });

  it("downloads, prints, new versions and shares each leave a line", () => {
    let s = as("hr");
    const steps: [Action, string][] = [
      [{ type: "doc", op: { op: "take", docId: id, by: P.hrId,
        how: "watermarked", on: d.expiry.asOf } },
      "people.document-downloaded"],
      [{ type: "doc", op: { op: "take", docId: id, by: P.hrId,
        how: "print", on: d.expiry.asOf } }, "people.document-printed"],
      [{ type: "doc", op: { op: "add", add: { docId: id, version: 2,
        fileName: "new.pdf", bytes: 10, note: "Renewed", by: P.hrId,
        on: d.expiry.asOf, expiresOn: "2031-01-01" } } },
      "people.document-version-added"],
      [{ type: "doc", op: { op: "share", share: { docId: id,
        by: P.hrId, toId: P.gmId, on: d.expiry.asOf } } },
      "people.document-shared"]];
    for (const [a, code] of steps) {
      s = run(s, a);
      expect(s.auditAdded.at(-1)!.action).toBe(code);
    }
    expect(s.auditAdded).toHaveLength(4);
  });

  it("a new version moves the end date and clears the expired flag",
    () => {
      const before = resolveDoc(ctx(), "passport", passport.id)!;
      const s = reduce(as("hr"), { type: "doc", op: { op: "add", add: {
        docId: id, version: 2, fileName: "new.pdf", bytes: 10,
        note: "Renewed", by: P.hrId, on: d.expiry.asOf,
        expiresOn: "2031-01-01" } } });
      const after = resolveDoc(ctx(s), "passport", passport.id)!;
      expect(after.expiresOn).toBe("2031-01-01");
      expect(after.daysLeft!).toBeGreaterThan(0);
      expect(after.versions).toHaveLength(before.versions.length + 1);
      expect(after.uploadedBy).toBe(P.hrId);
    });
});

describe("automation: what the file says against the record", () => {
  it("flags an expired paper and reads one line from it", () => {
    const expired = feed.find((r) => r.daysLeft < 0 &&
      r.kind === "passport")!;
    const x = doc(expired.id);
    expect(x.daysLeft!).toBeLessThan(0);
    expect(x.summary).toMatch(/^Passport, number .*, ends /);
  });

  it("flags the one passport whose number differs from the record", () => {
    const id = mismatchId(d)!;
    const x = doc(id);
    expect(x.mismatch).toBe(true);
    expect(x.number).not.toBe(x.recordNumber);
    const others = allDocs(ctx()).filter((y) => y.mismatch);
    expect(others.map((y) => y.id)).toEqual([`passport/${id}`]);
  });
});

describe("links", () => {
  it("a link names the kind, the subject and the field", () => {
    expect(docHref("passport", "exp-001-passport", "expiry"))
      .toBe("#/doc/passport/exp-001-passport/expiry");
    expect(docRefHref("passport/exp-001-passport"))
      .toBe("#/doc/passport/exp-001-passport");
  });

  it("every kind is a known kind", () => {
    for (const k of KIND_LIST) expect(isDocKind(k)).toBe(true);
    expect(isDocKind("nonsense")).toBe(false);
  });

  it("a shared document opens from the message", () => {
    const href = refHref(d, as("hr"), { kind: "document",
      id: `passport/${passport.id}`, label: "Passport" });
    expect(href).toBe(`#/doc/passport/${passport.id}`);
  });
});
