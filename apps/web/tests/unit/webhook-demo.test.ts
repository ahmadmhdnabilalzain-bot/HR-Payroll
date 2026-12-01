import { describe, expect, it } from "vitest";
import { WEBHOOK_EVENT_TYPES } from "@payroll/contract";
import { mayOpen } from "../../src/nav/registry";
import { EVENT_INFO, eventInfo, examplePayload, serverTypeOf, wireOf }
  from "../../src/setup/access/hookEvents";
import { epochOf, maskSecret, newWebhookSecret, signatureFor,
  signatureMatches, SECRET_PREFIX } from "../../src/setup/access/hookSign";
import { urlProblem } from "../../src/setup/access/hookUrl";
import { ACCESS_INITIAL, reduceAccess } from "../../src/setup/access/state";

const MONEY_LIKE = /\d[\d,]*\.\d{2}|\d{1,3}(,\d{3})+|AED|\$|£/;

describe("webhook event types", () => {
  it("lists exactly the server's types plus ping", () => {
    const names = EVENT_INFO.map((e) => e.type).sort();
    expect(names).toEqual([...WEBHOOK_EVENT_TYPES, "ping"].sort());
  });

  it("maps the demo's pay run action to the server type", () => {
    expect(serverTypeOf("payrun.signed-off")).toBe("pay-run.signed-off");
    expect(serverTypeOf("employee.created")).toBe("employee.created");
    expect(serverTypeOf("unknown.thing")).toBe("ping");
  });

  it("no longer maps the old pay-run.approved name", () => {
    expect(serverTypeOf("payrun.approved")).toBe("ping");
    expect(EVENT_INFO.map((e) => e.type)).not.toContain("pay-run.approved");
  });

  it("keeps the word approved out of every payload preview", () => {
    for (const e of EVENT_INFO) {
      expect(examplePayload(e, "2026-12-01T09:00:00"), e.type)
        .not.toMatch(/approv/i);
    }
  });

  it("keeps every example body free of money-looking text", () => {
    for (const e of EVENT_INFO) {
      const body = examplePayload(e, "2026-12-01T09:00:00");
      expect(body, e.type).not.toMatch(MONEY_LIKE);
    }
  });

  it("previews the pay run body with its outcome signed off", () => {
    const info = eventInfo("pay-run.signed-off")!;
    const body = JSON.parse(examplePayload(info, "2026-12-01T09:00:00"));
    expect(body.type).toBe("pay-run.signed-off");
    expect(body.data).toEqual({ entityType: "pay-run",
      entityId: "00000000-0000-4000-8000-000000000003",
      outcome: "signed-off" });
  });

  it("keeps the outcome out of events that carry none", () => {
    const info = eventInfo("employee.created")!;
    const body = JSON.parse(examplePayload(info, "2026-12-01T09:00:00"));
    expect(body.data).not.toHaveProperty("outcome");
  });

  it("builds a delivery's wire with the three headers and a thin body",
    () => {
      const w = wireOf({ eventId: "evt_1", eventAction: "payrun.signed-off",
        at: "2026-10-27T09:50:00" });
      expect(w.type).toBe("pay-run.signed-off");
      expect(w.headers.map((h) => h.name)).toEqual(["x-webhook-id",
        "x-webhook-timestamp"]);
      expect(JSON.parse(w.body).data).not.toHaveProperty("amount");
      expect(JSON.parse(w.body).data.outcome).toBe("signed-off");
      expect(w.body).not.toMatch(MONEY_LIKE);
    });
});

describe("pay-run preview for the IT seat", () => {
  it("does not let the IT seat open the pay run pages", () => {
    expect(mayOpen("it", { section: "pay-run" })).toBe(false);
    expect(mayOpen("it", { section: "pay-run", rest: ["run-001"] }))
      .toBe(false);
  });
});

describe("endpoint address rule", () => {
  it("accepts a public https address", () => {
    expect(urlProblem("https://hooks.example.com/payroll")).toBeNull();
  });

  it("refuses anything that is not https", () => {
    expect(urlProblem("http://hooks.example.com/x")).toBe("notHttps");
  });

  it("refuses localhost and this computer", () => {
    expect(urlProblem("https://localhost/x")).toBe("local");
    expect(urlProblem("https://app.localhost/x")).toBe("local");
    expect(urlProblem("https://127.0.0.1/x")).toBe("private");
    expect(urlProblem("https://[::1]/x")).toBe("private");
  });

  it("refuses private network addresses", () => {
    expect(urlProblem("https://10.1.2.3/x")).toBe("private");
    expect(urlProblem("https://192.168.1.9/x")).toBe("private");
    expect(urlProblem("https://172.20.0.1/x")).toBe("private");
    expect(urlProblem("https://169.254.1.1/x")).toBe("private");
    expect(urlProblem("https://[fd00::1]/x")).toBe("private");
  });

  it("allows 172.32 and other public addresses", () => {
    expect(urlProblem("https://172.32.0.1/x")).toBeNull();
    expect(urlProblem("https://8.8.4.4/x")).toBeNull();
  });

  it("says when the text is not an address", () => {
    expect(urlProblem("not a url")).toBe("notUrl");
    expect(urlProblem("")).toBe("notUrl");
  });

  it("refuses a one-word host as not public", () => {
    expect(urlProblem("https://intranet/x")).toBe("local");
  });
});

describe("signing", () => {
  it("names the demo secret with its prefix and masks it", () => {
    const secret = newWebhookSecret();
    expect(secret.startsWith(SECRET_PREFIX)).toBe(true);
    expect(maskSecret(secret)).not.toContain("demo");
    expect(maskSecret(secret).startsWith("whsec_…")).toBe(true);
  });

  it("reads the demo time as seconds since the epoch", () => {
    expect(epochOf("1970-01-01T00:00:00")).toBe(0);
    expect(epochOf("2026-10-27T09:50:00"))
      .toBe(Date.UTC(2026, 9, 27, 9, 50) / 1000);
  });

  it("verifies a signature and rejects a changed body", async () => {
    if (globalThis.crypto?.subtle === undefined) return;
    const secret = newWebhookSecret();
    const body = '{"id":"evt_1"}';
    const sig = await signatureFor(secret, "evt_1", "100", body);
    expect(sig).toMatch(/^v1=[0-9a-f]{64}$/);
    expect(await signatureMatches(secret, "evt_1", "100", body, sig ?? ""))
      .toBe(true);
    expect(await signatureMatches(secret, "evt_1", "100", body + " ",
      sig ?? "")).toBe(false);
    expect(await signatureMatches(newWebhookSecret(), "evt_1",
      "100", body, sig ?? "")).toBe(false);
  });
});

describe("demo state for endpoints and replays", () => {
  const stamp = { by: "emp-001", role: "IT", on: "2026-12-01" };

  it("records replays and added endpoints without the secret", () => {
    let s = reduceAccess(ACCESS_INITIAL, { type: "hook-replay", id: "d1",
      stamp });
    expect(s.hooksReplayed.d1).toEqual(stamp);
    s = reduceAccess(s, { type: "hook-add", hook: { id: "hook-n3",
      name: "Demo", url: "https://h.example.com/x",
      events: ["employee.created"],
      secretMasked: "whsec_…abcd", secretDigest: "0".repeat(64),
      byId: "emp-001", stamp } });
    expect(s.hooksAdded).toHaveLength(1);
    expect(JSON.stringify(s.hooksAdded)).not.toContain("whsec_demo");
  });
});
