import { mfaToken, recorder, type Hit } from "./api-flow";
import { itSeat } from "./conformance-monitor";
import { employeeSeat } from "./conformance-messaging";
import { makeApp, PASSWORD } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

export interface World {
  ctx: Ctx;
  hits: Hit[];
  hit: ReturnType<typeof recorder>;
  c: string;
  owner: string;
  it: string;
  /** Two employees with their own seats. */
  a: { id: string; token: string };
  b: { id: string; token: string };
}

/** A company with an owner, an IT seat and two employee seats. */
export async function world(opts: Parameters<typeof makeApp>[0] = {},
  name = "msg", same?: Ctx): Promise<World> {
  const ctx = same ?? await makeApp(opts);
  const hits: Hit[] = [];
  const hit = recorder(ctx, hits);
  const email = `${name}@example.com`;
  const su = await hit("signup", null, null, {}, { companyName:
    `${name} LLC`, email, password: PASSWORD, displayName: "Owner" });
  const c = su.body.memberships[0].companyId as string;
  const owner = await mfaToken(ctx, hit, su.body.token, email);
  const it = await itSeat(ctx, hit, owner, c, `${name}-it@example.com`);
  const a = await employeeSeat(hit, owner, c, "7001");
  const b = await employeeSeat(hit, owner, c, "7002");
  return { ctx, hits, hit, c, owner, it, a, b };
}

/** The audit rows of a company as text (oldest first). */
export async function auditText(w: World): Promise<string> {
  const rows = await w.ctx.deps.db.query(
    `SELECT action, entity_type, entity_id, data FROM audit_events
     WHERE company_id = $1 ORDER BY seq`, [w.c]);
  return JSON.stringify(rows);
}
