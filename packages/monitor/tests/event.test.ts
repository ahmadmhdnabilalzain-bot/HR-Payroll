import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { guard, scrubEvent, scrubTransaction } from "../src/event";
import { opaqueUserId } from "../src/sha256";
import {
  AMOUNTS,
  EIDS,
  EMAILS,
  IBANS,
  PHONES,
  TOKENS,
  compact,
} from "./samples";

/** Every free-form place the SDK or a caller can put data in. */
function dirty(v: string): Record<string, unknown> {
  return {
    event_id: "0123456789abcdef0123456789abcdef",
    timestamp: 1_700_000_000,
    platform: "node",
    level: "error",
    release: "abc1234",
    environment: "production",
    server_name: `host-${v}`,
    message: `Failed for ${v}`,
    logentry: { message: `Failed %s`, params: [v] },
    exception: { values: [{
      type: "ApiError",
      value: `Cannot pay ${v}`,
      mechanism: { type: "generic", handled: false, data: { v } },
      stacktrace: { frames: [{
        filename: `/app/src/pay.ts?token=${v}#${v}`,
        function: "payOne", lineno: 10, colno: 4, in_app: true,
        vars: { salary: v, iban: v }, pre_context: [`const x = "${v}"`],
        context_line: `pay("${v}")`, post_context: [`// ${v}`],
      }] },
    }] },
    breadcrumbs: [{ category: "console", message: v, data: { v } },
      { category: "fetch", data: { url: `/people?name=${v}`, v } }],
    request: { url: `https://x.example/v1/people/${v}?q=${v}`,
      method: "POST", query_string: `q=${v}`, cookies: { sid: v },
      headers: { authorization: `Bearer ${v}`, cookie: v },
      data: { salary: v, iban: v }, env: { REMOTE_ADDR: "10.1.2.3" } },
    user: { id: "user-42", email: v, username: v, ip_address: "10.1.2.3",
      name: v },
    extra: { v, nested: { v } },
    contexts: { device: { name: v }, os: { name: v },
      custom: { v }, runtime: { name: "node", version: "22.23.5" } },
    tags: { employee: v, tenant: "attacker", route: "/v1/people/x" },
    modules: { [v]: "1.0.0" },
    fingerprint: [v],
    transaction: `/v1/people/${v}/pay`,
    spans: [{ description: v }],
    sdk: { name: "sentry.javascript.node", version: "11.20.0" },
  };
}

const NEEDLES = [...AMOUNTS, ...IBANS, ...EIDS, ...PHONES, ...EMAILS,
  ...TOKENS, "10.1.2.3", "user-42", "host-"];

function leaks(out: unknown, v: string): boolean {
  const json = JSON.stringify(out);
  return json.includes(v) || compact(json).includes(compact(v));
}

describe("scrubEvent builds only what is on the list", () => {
  it("no sensitive value survives in any field, for every sample", () => {
    for (const v of [...AMOUNTS, ...IBANS, ...EIDS, ...PHONES, ...EMAILS,
      ...TOKENS]) {
      const out = scrubEvent(dirty(v), { tenant: "acme" });
      expect(leaks(out, v), `${v}\n${JSON.stringify(out)}`).toBe(false);
      for (const n of ["10.1.2.3", "user-42", "host-"]) {
        expect(JSON.stringify(out)).not.toContain(n);
      }
    }
  });

  it("property: random sensitive value, random place", () => {
    const value = fc.constantFrom(...NEEDLES.slice(0, -3));
    fc.assert(fc.property(value, (v) => !leaks(scrubEvent(dirty(v)), v)),
      { numRuns: 200 });
  });

  it("drops request, breadcrumbs, extra, contexts, modules, spans", () => {
    const out = scrubEvent(dirty("AED 1,000"), { tenant: "acme" });
    for (const k of ["request", "breadcrumbs", "extra", "modules",
      "server_name", "fingerprint", "logentry", "spans"]) {
      expect(out, k).not.toHaveProperty(k);
    }
    expect(Object.keys(out.contexts as object)).toEqual(["runtime"]);
  });

  it("keeps type, message with values replaced, frames, release", () => {
    const out = scrubEvent(dirty("AED 1,000"), { tenant: "acme" }) as {
      release: string; message: string;
      exception: { values: { type: string; value: string;
        stacktrace: { frames: Record<string, unknown>[] } }[] };
    };
    expect(out.release).toBe("abc1234");
    expect(out.message).toBe("Failed for <amount>");
    const [ex] = out.exception.values;
    expect(ex?.type).toBe("ApiError");
    expect(ex?.value).toBe("Cannot pay <amount>");
    const [fr] = ex?.stacktrace.frames ?? [];
    expect(fr).toEqual({ filename: "/app/src/pay.ts", function: "payOne",
      lineno: 10, colno: 4, in_app: true });
  });

  it("route is a pattern, the tenant tag comes from config only", () => {
    const out = scrubEvent(dirty("ahmed-khan"), { tenant: "acme" }) as {
      transaction: string; tags: Record<string, string> };
    expect(out.transaction).toBe("/v1/people/:id/pay");
    expect(out.tags).toEqual({ tenant: "acme", route: "/v1/people/x" });
  });

  it("user is only an opaque hash of the id", () => {
    const out = scrubEvent(dirty("x")) as { user: Record<string, string> };
    expect(out.user).toEqual({ id: opaqueUserId("user-42") });
    expect(out.user.id).toMatch(/^[0-9a-f]{16}$/);
    expect(out.user.id).not.toContain("user-42");
  });

  it("an unknown new field is not copied", () => {
    const out = scrubEvent({ ...dirty("x"), brandNew: { pay: "AED 9" } });
    expect(out).not.toHaveProperty("brandNew");
  });

  it("hostile type and tag shapes are replaced or dropped", () => {
    const ev = dirty("x");
    (ev.exception as { values: { type: string }[] }).values[0]!.type =
      "Employee Ahmed 5000";
    (ev.tags as Record<string, string>).request_id = "a b c; AED 5000";
    const out = scrubEvent(ev) as { exception: { values: { type: string }[] };
      tags: Record<string, string> };
    expect(out.exception.values[0]?.type).toBe("Error");
    expect(out.tags).not.toHaveProperty("request_id");
  });

  it("a transaction keeps route and timing, no spans", () => {
    const out = scrubTransaction({ ...dirty("x"), type: "transaction",
      start_timestamp: 5 }) as Record<string, unknown>;
    expect(out.type).toBe("transaction");
    expect(out.spans).toEqual([]);
    expect(out.start_timestamp).toBe(5);
  });
});

describe("guard fails closed", () => {
  it("a scrubber that throws drops the event and says why", () => {
    const reasons: string[] = [];
    const run = guard(() => { throw new RangeError("boom AED 5,000"); },
      (r) => reasons.push(r));
    expect(run({})).toBeNull();
    expect(reasons).toEqual(["RangeError"]);
  });

  it("a non-object event, or a bad return, is dropped", () => {
    expect(guard((e: unknown) => scrubEvent(e))("nope")).toBeNull();
    expect(guard(() => null)({})).toBeNull();
  });

  it("a hostile getter that throws is dropped, not passed through", () => {
    const evil = {};
    Object.defineProperty(evil, "message", { enumerable: true,
      get() { throw new Error("trap"); } });
    expect(guard((e: unknown) => scrubEvent(e))(evil)).toBeNull();
  });
});
