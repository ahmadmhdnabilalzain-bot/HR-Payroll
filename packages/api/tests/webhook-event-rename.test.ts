import { WebhookEndpoint, WebhookEvent } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { webhookFanOut } from "../src/webhooks/fanout";
import { deliverDueWebhooks } from "../src/webhooks/deliver";
import { enterOf, rowsOf } from "./helpers/channel-jobs";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const HOST = "rename.example.com";
/** The stored name from before the rename; only tests may write it. */
const OLD = "pay-run.approved";
const NEW = "pay-run.signed-off";
const RUN = "00000000-0000-4000-8000-0000000000b1";

async function world(name: string) {
  const ctx = await makeApp();
  const s = await seedCompany(ctx, name);
  ctx.fakes.dns.set(HOST, ["93.184.216.34"]);
  const ep = await call(ctx.app, s.owner.token, s.companyId, "POST",
    "/v1/webhook-endpoints", { url: `https://${HOST}/in`,
      events: ["employee.created"] });
  expect(ep.status, ep.text).toBe(201);
  return { ctx, s, ep: ep.body as { id: string } };
}

/** Stores a subscription list directly, as a row written before the rename. */
const store = (ctx: Ctx, s: Seeded, id: string, events: string[]) =>
  rowsOf(ctx, s.companyId,
    "UPDATE webhook_endpoints SET events = $2::text[] WHERE id = $1",
    [id, events]);

/** A pay run signed off, fanned out in its own tenant transaction. */
const signOff = (ctx: Ctx, s: Seeded) => enterOf(ctx)(
  { companyId: s.companyId, userId: null }, (tx) => webhookFanOut(
    { tx, deps: ctx.deps, companyId: s.companyId },
    { type: NEW, payRunId: RUN, period: { year: 2026, month: 11 } } as never));

describe("webhook event rename", () => {
  it("an endpoint stored under the old name still gets the new event",
    async () => {
      const { ctx, s, ep } = await world("ren");
      await store(ctx, s, ep.id, [OLD]);
      await signOff(ctx, s);
      const evs = await rowsOf<{ type: string }>(ctx, s.companyId,
        "SELECT type FROM webhook_events");
      expect(evs.map((e) => e.type)).toEqual([NEW]);
      const dels = await rowsOf<{ endpoint_id: string }>(ctx, s.companyId,
        "SELECT endpoint_id FROM webhook_deliveries");
      expect(dels.map((d) => d.endpoint_id)).toEqual([ep.id]);
      const out = await deliverDueWebhooks(enterOf(ctx), ctx.deps);
      expect(out.succeeded).toBe(1);
      const req = ctx.fakes.http.requests[0]!;
      const parsed = WebhookEvent.safeParse(JSON.parse(req.body!));
      expect(parsed.success).toBe(true);
      expect(parsed.success && parsed.data.type).toBe(NEW);
    });

  it("the endpoint list shows the new name only", async () => {
    const { ctx, s, ep } = await world("rel");
    await store(ctx, s, ep.id, [OLD]);
    const list = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/webhook-endpoints");
    expect(list.status, list.text).toBe(200);
    expect(list.body.items[0].events).toEqual([NEW]);
    expect(list.text).not.toContain(OLD);
    expect(WebhookEndpoint.safeParse(list.body.items[0]).success).toBe(true);
  });

  it("a stored list holding both names shows the new name once",
    async () => {
      const { ctx, s, ep } = await world("rem");
      await store(ctx, s, ep.id, [OLD, "employee.created", NEW]);
      const list = await call(ctx.app, s.owner.token, s.companyId, "GET",
        "/v1/webhook-endpoints");
      expect(list.body.items[0].events).toEqual([NEW, "employee.created"]);
    });

  it("an update keeps the events as the new name, never the old",
    async () => {
      const { ctx, s, ep } = await world("ree");
      await store(ctx, s, ep.id, [OLD]);
      const patch = await call(ctx.app, s.owner.token, s.companyId, "PATCH",
        `/v1/webhook-endpoints/${ep.id}`, { description: "Payroll feed" });
      expect(patch.status, patch.text).toBe(200);
      expect(patch.body.events).toEqual([NEW]);
      expect(patch.text).not.toContain(OLD);
      const [row] = await rowsOf<{ events: string[] }>(ctx, s.companyId,
        "SELECT events FROM webhook_endpoints WHERE id = $1", [ep.id]);
      expect(row!.events).toEqual([NEW]);
    });
});
