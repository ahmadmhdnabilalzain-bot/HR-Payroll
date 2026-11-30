import { generateKeyPairSync, sign } from "node:crypto";
import { buildPack, PACKS } from "@payroll/tenant";
import { withTenant } from "../../src/db/tenant";
import { applyPack } from "../../src/tenant/pack-apply";
import { member, seedCompany, type Seeded, type SeedUser } from "./seed";
import { call, makeApp, type Res } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const raw = publicKey.export({ format: "der", type: "spki" });
const signers = { "helpdesk-test": raw.subarray(-32).toString("base64") };

/** A signed pack that does one thing: switch `helpdesk` on or off. */
export async function setHelpdeskModule(ctx: Ctx, companyId: string,
  userId: string, enabled: boolean): Promise<void> {
  const base = PACKS["najma"]!;
  const manifest = { ...base.manifest, id: "helpdesk-test",
    extends: ["base@1", "sector-sme@1"] };
  const p = buildPack({ packFormat: 1, manifest,
    config: { modules: { helpdesk: { enabled, flags: {}, settings: {} } } },
    assets: {} });
  const signed = { ...p, signature: { alg: "ed25519" as const,
    keyId: "helpdesk-test", sig: sign(null, Buffer.from(p.digest),
      privateKey).toString("base64") } };
  const { db: _db, ...hd } = ctx.deps;
  await withTenant(ctx.deps.db, { companyId, userId }, (tx) =>
    applyPack(tx, hd, { pack: signed, companyId, appliedBy: userId,
      reviewedBy: null, signers }).then(() => undefined));
}

/** The grants a company gives a role (the seat is read from them). */
export async function setRoleGrants(ctx: Ctx, s: Seeded, role: string,
  grants: string[]): Promise<void> {
  await withTenant(ctx.deps.db, { companyId: s.companyId,
    userId: s.owner.userId }, (tx) => tx.query(
    `UPDATE tenant_role_grants SET grants = $3::text[]
     WHERE company_id = $1 AND role_id = $2`,
    [s.companyId, role, grants]).then(() => undefined));
}

export interface HelpdeskWorld {
  ctx: Ctx;
  s: Seeded;
  /** A company that never switched the module on. */
  off: Seeded;
  /** A company whose employees hold a read-only grant. */
  ro: Seeded;
  /** The company's `manager` role holds the service_agent grant. */
  agent: SeedUser;
  /** An agent in the queues, and a second requester. */
  req: SeedUser;
  req2: SeedUser;
  it: SeedUser;
  /** A staff queue and a customer queue, made by the owner. */
  staffQueue: string;
  customerQueue: string;
  policy: string;
  by: (u: SeedUser, method: string, path: string, body?: unknown) =>
    Promise<Res>;
}

export const code = (r: Res): string | undefined => r.body?.error?.code;

/** Two companies with the helpdesk on, a seat of each kind, and one
 * queue per kind on the standard policy. */
export async function helpdeskWorld(tag: string): Promise<HelpdeskWorld> {
  const ctx = await makeApp();
  const s = await seedCompany(ctx, `${tag}a`);
  const off = await seedCompany(ctx, `${tag}b`);
  const ro = await seedCompany(ctx, `${tag}c`);
  await setHelpdeskModule(ctx, s.companyId, s.owner.userId, true);
  await setHelpdeskModule(ctx, ro.companyId, ro.owner.userId, true);
  const by = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  await setRoleGrants(ctx, s, "manager", ["service_agent"]);
  await setRoleGrants(ctx, ro, "employee", ["auditor_readonly"]);
  const req2 = await member(ctx, s.owner, s.companyId,
    `${tag}req2@example.com`, "employee");
  const it = await member(ctx, s.owner, s.companyId,
    `${tag}it@example.com`, "employee");
  await withTenant(ctx.deps.db, { companyId: s.companyId,
    userId: s.owner.userId }, (tx) => tx.query(
    "UPDATE memberships SET role = 'it' WHERE company_id = $1 " +
    "AND user_id = $2", [s.companyId, it.userId]));
  const std = { low: { firstMin: 480, resolveMin: 2400 },
    normal: { firstMin: 240, resolveMin: 1440 },
    high: { firstMin: 120, resolveMin: 720 },
    urgent: { firstMin: 60, resolveMin: 240 } };
  const pol = await by(s.owner, "POST", "/v1/helpdesk/policies",
    { name: { en: "Standard", ar: "" }, targets: std });
  if (pol.status !== 201) throw new Error(`policy ${pol.status} ${pol.text}`);
  const members = [s.manager.userId, it.userId];
  const mk = async (name: string, kind: string, keywords: string[]) => {
    const r = await by(s.owner, "POST", "/v1/helpdesk/queues", { name:
      { en: name, ar: "" }, kind, members, lead: s.manager.userId,
    auto: "round-robin", policyId: pol.body.id, keywords });
    if (r.status !== 201) throw new Error(`queue ${r.status} ${r.text}`);
    return r.body.id as string;
  };
  const staffQueue = await mk("IT requests", "staff", ["vpn", "laptop"]);
  const customerQueue = await mk("Support", "customer", ["card"]);
  return { ctx, s, off, ro, agent: s.manager, req: s.employee, req2, it,
    staffQueue, customerQueue, policy: pol.body.id, by };
}
