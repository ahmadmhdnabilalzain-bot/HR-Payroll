import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  CHANNEL_IDS,
  PaymentError,
  channelFor,
  checkManifest,
  cleanReference,
  demoFunds,
  demoStatus,
  draftEmail,
  fils,
  parseChannelSetting,
  preparePackage,
  sumLines,
  type ChannelId,
  type ChannelSetting,
  type PayFile,
  type PackageLine,
} from "../src/index";

/**
 * The payment channel port (LEDGER 24cb): table tests per channel, the
 * package totals as a property, and the rules that hold for every
 * channel (no cancel, no credential, a refusal for a file that does not
 * match its run).
 */
const HASH = "0123456789abcdef".repeat(4);
const lines = (...f: number[]): PackageLine[] => f.map((n, i) =>
  ({ line: i + 1, fils: fils(BigInt(n)) }));
const file = (l: PackageLine[], sha = HASH): PayFile => ({
  name: "0000000123456261029093000.SIF", text: "EDR,1\nSCR,2\n",
  sha256: sha, lines: l });
const run = (l: PackageLine[]) => ({ id: "run-1", count: l.length,
  total: sumLines(l) });
const set = (id: ChannelId, more: Partial<ChannelSetting> = {}):
  ChannelSetting => ({ id, name: "", ...more });

describe("preparePackage", () => {
  const l = lines(100050, 250000, 1);
  it("keeps the text and totals the lines", () => {
    const p = preparePackage(file(l), run(l));
    expect(p.text).toBe("EDR,1\nSCR,2\n");
    expect(p.manifest).toMatchObject({ runId: "run-1", count: 3,
      total: fils(350051n), fileHash: HASH });
    expect(p.manifest.lines).toEqual(l);
    expect(() => checkManifest(p.manifest)).not.toThrow();
  });

  const refused: [string, () => unknown, string][] = [
    ["a run total that differs", () => preparePackage(file(l),
      { ...run(l), total: fils(1n) }), "TOTALS_DIFFER"],
    ["a run count that differs", () => preparePackage(file(l),
      { ...run(l), count: 2 }), "TOTALS_DIFFER"],
    ["a hash that is not SHA-256 hex", () => preparePackage(
      file(l, "xyz"), run(l)), "BAD_HASH"],
    ["lines out of order", () => preparePackage(file([
      { line: 2, fils: fils(1n) }]), { id: "r", count: 1,
      total: fils(1n) }), "LINES_DIFFER"],
    ["a negative amount", () => preparePackage(file([
      { line: 1, fils: fils(-1n) }]), { id: "r", count: 1,
      total: fils(-1n) }), "LINES_DIFFER"],
    ["a manifest that no longer adds up", () => checkManifest({
      ...preparePackage(file(l), run(l)).manifest, total: fils(9n) }),
    "BAD_MANIFEST"],
  ];
  it.each(refused)("refuses %s", (_n, fn, code) => {
    expect(fn).toThrow(PaymentError);
    try { fn(); } catch (e) {
      expect((e as PaymentError).code).toBe(code);
    }
  });

  it("property: the manifest's total and count are the lines'", () => {
    fc.assert(fc.property(
      fc.array(fc.bigInt({ min: 0n, max: 10_000_000_000n }),
        { maxLength: 60 }),
      fc.stringMatching(/^[0-9a-f]{64}$/),
      (amounts, sha) => {
        const ls = amounts.map((a, i) => ({ line: i + 1, fils: fils(a) }));
        const p = preparePackage(file(ls, sha), run(ls));
        const sum = amounts.reduce((a, b) => a + b, 0n);
        expect(p.manifest.total).toBe(sum);
        expect(p.manifest.count).toBe(amounts.length);
        expect(sumLines(p.manifest.lines)).toBe(p.manifest.total);
      }));
  });

  it("property: a changed amount is refused, never sent", () => {
    fc.assert(fc.property(
      fc.array(fc.bigInt({ min: 1n, max: 1_000_000n }),
        { minLength: 1, maxLength: 30 }),
      fc.nat(), fc.bigInt({ min: 1n, max: 1000n }),
      (amounts, at, bump) => {
        const ls = amounts.map((a, i) => ({ line: i + 1, fils: fils(a) }));
        const i = at % ls.length;
        const tampered = ls.map((x, j) => j === i
          ? { ...x, fils: fils(x.fils + bump) } : x);
        expect(() => preparePackage(file(tampered), run(ls)))
          .toThrow(PaymentError);
      }));
  });
});

describe("every channel", () => {
  it.each(CHANNEL_IDS)("%s has no cancel and no credential", (id) => {
    const ch = channelFor(set(id));
    // `results` (result lines) only where the channel hears back.
    expect(Object.keys(ch).filter((k) => k !== "results").sort()).toEqual(
      ["describe", "funds", "prepare", "status", "submit"]);
    expect(Object.keys(ch)).not.toContain("cancel");
    const d = ch.describe();
    expect(d.id).toBe(id);
    expect(JSON.stringify(d)).not.toMatch(/password|token|secret|AE\d/i);
  });

  it("describes in keys and ids, never a sentence with 'bank'", () => {
    for (const id of CHANNEL_IDS) {
      const d = channelFor(set(id)).describe();
      expect(JSON.stringify(d)).not.toMatch(/bank|approv/i);
      expect(d.labelKey).toMatch(/^send\./);
      expect(d.helpKey).toMatch(/^help\./);
    }
  });
});

describe("file-download", () => {
  const l = lines(500, 600);
  const ch = channelFor(set("file-download"));
  const pkg = ch.prepare(file(l), run(l));
  it("names a person-typed route and sends nothing by itself", () => {
    expect(ch.describe()).toMatchObject({ kind: "file-download",
      simulated: false, sendsByItself: false, referenceTyped: true });
    expect(ch.describe().humanSteps.length).toBeGreaterThan(1);
  });
  it("records the reference a person typed", async () => {
    expect(await ch.submit(pkg, { reference: "  PORTAL-1027 " }))
      .toEqual({ reference: "PORTAL-1027", state: "recorded",
        channel: "file-download", simulated: false });
  });
  it.each([[undefined, "NEED_REFERENCE"], ["", "NEED_REFERENCE"],
    ["x", "BAD_REFERENCE"]])("refuses the reference %j", async (r, code) => {
    await expect(ch.submit(pkg, { reference: r as string }))
      .rejects.toMatchObject({ code });
  });
  it("cannot see the payer's side: every line is pending", async () => {
    const s = await ch.status("PORTAL-1027", pkg.manifest);
    expect(s.final).toBe(false);
    expect(s.lines.map((x) => x.state)).toEqual(["pending", "pending"]);
  });
});

describe("email-to-branch", () => {
  const l = lines(123456, 7);
  const ch = channelFor(set("email-to-branch"));
  const pkg = ch.prepare(file(l), run(l));
  it("builds the text and the attachment name, nothing more", () => {
    const e = draftEmail(pkg);
    expect(e.attachmentName).toBe("0000000123456261029093000.SIF");
    expect(e.subject).toContain(e.attachmentName);
    expect(e.body).toContain("Payments: 2");
    expect(e.body).toContain("Total: AED 1234.63");
    expect(e.body).toContain(HASH);
    expect(e.body).not.toMatch(/AE\d{6}|password/i);
    expect(ch.describe()).toMatchObject({ kind: "email",
      sendsByItself: false });
  });
  it("records the reference a person typed", async () => {
    expect((await ch.submit(pkg, { reference: "MAIL-77" })).state)
      .toBe("recorded");
    await expect(ch.submit(pkg, {})).rejects.toMatchObject({
      code: "NEED_REFERENCE" });
  });
});

describe("sandbox", () => {
  const l = lines(100, 200, 300, 400);
  const pkg = channelFor(set("sandbox")).prepare(file(l), run(l));
  it("is simulated, says so, and makes its own reference", async () => {
    const ch = channelFor(set("sandbox"));
    expect(ch.describe()).toMatchObject({ kind: "demo", simulated: true,
      referenceTyped: false });
    const r = await ch.submit(pkg, { reference: "ignored" });
    expect(r).toEqual({ reference: "SBX-01234567", state: "accepted",
      channel: "sandbox", simulated: true });
    expect(r.reference).not.toMatch(/\d{9,}/);
    // The same package always gets the same reference.
    expect(await ch.submit(pkg, {})).toEqual(r);
  });
  it("pays every line by default", async () => {
    const s = await channelFor(set("sandbox")).status("SBX-01234567",
      pkg.manifest);
    expect(s.final).toBe(true);
    expect(s.lines.every((x) => x.state === "paid" && x.reason === ""))
      .toBe(true);
  });
  it("rejects the lines the setting names, with a code", async () => {
    const ch = channelFor(set("sandbox", { rejectLines: [2, 4] }));
    const s = await ch.status("SBX-01234567", pkg.manifest);
    expect(s.lines.map((x) => `${x.line}:${x.state}:${x.reason}`))
      .toEqual(["1:paid:", "2:rejected:demo-rule", "3:paid:",
        "4:rejected:demo-rule"]);
  });
  it("answers the same twice, with no memory between calls", async () => {
    const a = await channelFor(set("sandbox", { rejectLines: [3] }))
      .status("SBX-1", pkg.manifest);
    const b = await channelFor(set("sandbox", { rejectLines: [3] }))
      .status("SBX-1", pkg.manifest);
    expect(b).toEqual(a);
  });
  it("property: paid and rejected lines add up to the file's total", () => {
    fc.assert(fc.asyncProperty(
      fc.array(fc.bigInt({ min: 0n, max: 1_000_000n }),
        { minLength: 1, maxLength: 40 }),
      fc.array(fc.integer({ min: 1, max: 40 }), { maxLength: 6 }),
      async (amounts, rej) => {
        const ls = amounts.map((a, i) => ({ line: i + 1, fils: fils(a) }));
        const ch = channelFor(set("sandbox", { rejectLines: rej }));
        const p = ch.prepare(file(ls), run(ls));
        const s = await ch.status("SBX-1", p.manifest);
        const paid = s.lines.filter((x) => x.state === "paid");
        const back = s.lines.filter((x) => x.state === "rejected");
        expect(paid.length + back.length).toBe(ls.length);
        expect(sumLines(paid) + sumLines(back)).toBe(p.manifest.total);
      }));
  });
});

describe("funds confirmation", () => {
  const l = lines(100, 200, 300);
  const m = channelFor(set("sandbox")).prepare(file(l), run(l)).manifest;
  it("the demo confirms by its rule and says it is simulated", async () => {
    expect(await channelFor(set("sandbox")).funds(m)).toEqual({
      state: "confirmed", total: m.total, simulated: true });
    expect(demoFunds(m, {}).state).toBe("confirmed");
  });
  it("the demo can say funds are short: every line comes back", async () => {
    const ch = channelFor(set("sandbox", { fundsShort: true }));
    expect((await ch.funds(m)).state).toBe("insufficient");
    const s = await ch.status("SBX-1", m);
    expect(s.lines.every((x) => x.state === "rejected" &&
      x.reason === "no-funds")).toBe(true);
    expect(sumLines(s.lines)).toBe(m.total);
  });
  it("a channel that cannot see the account does not guess", async () => {
    for (const id of ["file-download", "email-to-branch",
      "host-to-host"] as const) {
      const r = await channelFor(set(id)).funds(m).catch((e) => e);
      expect(r).toEqual({ state: "unknown", total: m.total,
        simulated: false });
    }
  });
  it("a link may answer, and its answer is passed on", async () => {
    const ch = channelFor(set("host-to-host"), {
      send: async () => ({ reference: "H-1" }),
      report: async () => [],
      funds: async (x) => ({ state: "insufficient", total: x.total,
        simulated: false }) });
    expect((await ch.funds(m)).state).toBe("insufficient");
  });
  it("the demo's status function equals the channel's", async () => {
    const rule = { rejectLines: [2], fundsShort: false };
    const viaChannel = await channelFor(set("sandbox", rule))
      .status("R", m);
    expect(demoStatus("R", m, rule)).toEqual(viaChannel);
  });
  it("only the demo channel takes the funds rule", () => {
    expect(parseChannelSetting({ id: "sandbox", fundsShort: true }))
      .toMatchObject({ ok: true, setting: { fundsShort: true } });
    expect(parseChannelSetting({ id: "file-download",
      fundsShort: true })).toEqual({ ok: false, field: "fundsShort" });
    expect(parseChannelSetting({ id: "sandbox", fundsShort: "yes" }))
      .toEqual({ ok: false, field: "fundsShort" });
  });
});

describe("host-to-host", () => {
  const l = lines(1);
  const pkg = preparePackage(file(l), run(l));
  it("refuses while no link is connected", async () => {
    const ch = channelFor(set("host-to-host"));
    expect(ch.describe()).toMatchObject({ kind: "host-to-host",
      simulated: false });
    await expect(ch.submit(pkg, {})).rejects.toMatchObject({
      code: "NOT_CONNECTED" });
    await expect(ch.status("X-1", pkg.manifest)).rejects.toMatchObject({
      code: "NOT_CONNECTED" });
  });
  it("uses a transport it is given, and reads its report", async () => {
    const ch = channelFor(set("host-to-host", { secretRef: "BANK_KEY" }), {
      send: async () => ({ reference: "H2H-9" }),
      report: async (_r, m) => m.lines.map((x) => ({ line: x.line,
        fils: x.fils, state: "accepted" as const, reason: "" as const })),
    });
    expect((await ch.submit(pkg, {})).state).toBe("queued");
    const s = await ch.status("H2H-9", pkg.manifest);
    expect(s.final).toBe(false);
  });
});

describe("the setting", () => {
  const ok: [unknown, ChannelSetting][] = [
    [{ id: "file-download" }, { id: "file-download", name: "" }],
    [{ id: "sandbox", name: " Demo channel ", rejectLines: [3, 1, 3] },
      { id: "sandbox", name: "Demo channel", rejectLines: [1, 3] }],
    [{ id: "email-to-branch", name: "Branch email" },
      { id: "email-to-branch", name: "Branch email" }],
  ];
  it.each(ok)("reads %j", (raw, want) => {
    expect(parseChannelSetting(raw)).toEqual({ ok: true, setting: want });
  });
  const bad: [unknown, string][] = [
    [null, "channel"], [{ id: "host-to-host" }, "id"], [{ id: "x" }, "id"],
    [{ id: "sandbox", name: 5 }, "name"],
    [{ id: "sandbox", name: "AE070331234567890123456" }, "name"],
    [{ id: "file-download", rejectLines: [1] }, "rejectLines"],
    [{ id: "sandbox", rejectLines: [0] }, "rejectLines"],
    [{ id: "sandbox", secretRef: "KEY_ONE" }, "secretRef"],
  ];
  it.each(bad)("refuses %j naming %s", (raw, field) => {
    expect(parseChannelSetting(raw)).toEqual({ ok: false, field });
  });
  it("accepts a secret name only for host to host, by name", () => {
    const all = ["host-to-host"] as const;
    expect(parseChannelSetting({ id: "host-to-host", secretRef: "KEY_ONE" },
      all)).toMatchObject({ ok: true });
    expect(parseChannelSetting({ id: "host-to-host",
      secretRef: "my password is x" }, all)).toEqual({ ok: false,
      field: "secretRef" });
  });
  it("cleans a typed reference", () => {
    expect(cleanReference("a\u0000b‮C")).toBe("a b C");
  });
});
