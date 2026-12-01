import { describe, expect, it } from "vitest";
import { maskSecret, newWebhookSecret }
  from "../../src/setup/access/hookSign";
import { digestOf } from "../../src/lib/secrets";
import { ACCESS_INITIAL, reduceAccess } from "../../src/setup/access/state";
import { gapAudit } from "../../src/demo/audit-gaps";
import { examplePayload, EVENT_INFO, wireOf }
  from "../../src/setup/access/hookEvents";

/**
 * A webhook signing secret is shown once, in the add panel, and nowhere
 * else. The story (state), the audit trail and the exports never hold
 * it: the store keeps only the masked form. Review item 4 (C4).
 */
const ID = "hook-n3";
const SECRET = newWebhookSecret();
const stamp = { by: "Hana Al Mansouri", role: "hr", on: "2026-12-01" };

/** Every string inside a value, for a leak search. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v !== null && typeof v === "object") {
    for (const x of Object.values(v)) strings(x, out);
  }
  return out;
}

describe("webhook signing secret is never stored", () => {
  const added = reduceAccess(ACCESS_INITIAL,
    { type: "hook-secret-shown", id: ID, stamp });

  it("the once-only display does not write the secret into the story",
    () => {
      const text = JSON.stringify(added);
      expect(text).not.toContain(SECRET);
      expect(text).toContain(ID);
    });

  it("adding the endpoint keeps only the masked form", () => {
    const hook = { id: ID, name: "Demo endpoint 3",
      url: "https://hooks.zarqan-demo.example/payroll", events: [
        "employee.created"], secretMasked: maskSecret(SECRET),
      secretDigest: digestOf(SECRET), byId: "p1",
      stamp };
    const next = reduceAccess(ACCESS_INITIAL,
      { type: "hook-add", hook });
    const text = strings(next).join("\n");
    expect(text).not.toContain(SECRET);
    expect(text).toContain(maskSecret(SECRET));
  });

  it("the audit lines for add and secret display carry no secret", () => {
    const c = { who: stamp.by, make: (action: string, area: string,
      subject: unknown, summary: string) => ({ action, area, subject,
      summary }) };
    const lines = [
      gapAudit({ type: "hook-secret-shown", id: ID, stamp }, c as never),
      gapAudit({ type: "hook-add", hook: { id: ID, name: "x", url: "https:" +
        "//a.example/x", events: [], secretMasked: maskSecret(SECRET),
      secretDigest: digestOf(SECRET),
      byId: "p1", stamp } }, c as never),
    ];
    const text = JSON.stringify(lines);
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain("whsec_demo_");
  });

  it("the masked form shows only the last four characters", () => {
    expect(maskSecret(SECRET)).toBe("whsec_…" + SECRET.slice(-4));
    expect(maskSecret(SECRET).length).toBeLessThan(SECRET.length);
  });

  it("the replay and the Demo receiver never rebuild the secret", () => {
    const wires = [wireOf({ eventId: "evt_1", eventAction:
      "payrun.signed-off", at: "2026-10-27T09:50:00" }),
    ...EVENT_INFO.map((e) => ({ id: e.type, ts: "1",
      body: examplePayload(e, "2026-10-27T09:50:00"), type: e.type,
      headers: [] }))];
    const text = JSON.stringify(wires);
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain("whsec_demo_");
  });

  it("every hook audit line, however it is written, is free of it", () => {
    const hook = { id: ID, name: "Demo endpoint 3",
      url: "https://hooks.zarqan-demo.example/payroll",
      events: ["employee.created"], secretMasked: maskSecret(SECRET),
      secretDigest: digestOf(SECRET),
      byId: "p1", stamp };
    const c = { who: stamp.by, make: (action: string, area: string,
      subject: unknown, summary: string) => ({ action, area, subject,
      summary }) };
    const actions = [
      { type: "hook-secret-shown", id: ID, stamp },
      { type: "hook-add", hook },
      { type: "hook-replay", id: "d1", stamp },
      { type: "hook-resend", id: "d1", stamp },
      { type: "hook-unresend", id: "d1" },
    ] as const;
    const lines = actions.map((a) => gapAudit(a as never, c as never));
    const text = JSON.stringify(lines);
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain("whsec_demo");
    expect(text).toContain(ID);
  });
});
