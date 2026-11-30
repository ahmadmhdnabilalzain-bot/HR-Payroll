import { generateKeyPairSync, sign } from "node:crypto";
import { buildPack, PACKS } from "@payroll/tenant";
import { withTenant } from "../../src/db/tenant";
import { applyPack } from "../../src/tenant/pack-apply";
import { member, seedCompany, type Seeded, type SeedUser } from "./seed";
import { call, makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const raw = publicKey.export({ format: "der", type: "spki" });
const signers = { "crm-test": raw.subarray(-32).toString("base64") };

/** A signed pack that does one thing: switch the module `crm` on/off. */
export async function setCrmModule(ctx: Ctx, companyId: string,
  userId: string, enabled: boolean): Promise<void> {
  const base = PACKS["najma"]!;
  const manifest = { ...base.manifest, id: "crm-test",
    extends: ["base@1", "sector-sme@1"] };
  const p = buildPack({ packFormat: 1, manifest,
    config: { modules: { crm: { enabled, flags: {}, settings: {} } } },
    assets: {} });
  const signed = { ...p, signature: { alg: "ed25519" as const,
    keyId: "crm-test", sig: sign(null, Buffer.from(p.digest), privateKey)
      .toString("base64") } };
  const { db: _db, ...hd } = ctx.deps;
  await withTenant(ctx.deps.db, { companyId, userId }, (tx) =>
    applyPack(tx, hd, { pack: signed, companyId, appliedBy: userId,
      reviewedBy: null, signers }).then(() => undefined));
}

export interface CrmWorld {
  ctx: Ctx;
  s: Seeded;
  /** Another company, module ON too, for the isolation tests. */
  other: Seeded;
  /** A company that never switched the module on. */
  off: Seeded;
  /** Two users with a sales_rep seat, one finance_read, one none. */
  rep: SeedUser;
  rep2: SeedUser;
  read: SeedUser;
  none: SeedUser;
  by: (u: SeedUser, method: string, path: string, body?: unknown) =>
    ReturnType<typeof call>;
}

/** An app with two companies that have CRM on and a seat per role. */
export async function crmWorld(tag: string): Promise<CrmWorld> {
  const ctx = await makeApp();
  const s = await seedCompany(ctx, `${tag}a`);
  const other = await seedCompany(ctx, `${tag}b`);
  const off = await seedCompany(ctx, `${tag}c`);
  await setCrmModule(ctx, s.companyId, s.owner.userId, true);
  await setCrmModule(ctx, other.companyId, other.owner.userId, true);
  const by = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  // The company's `manager` and `employee` users have no CRM seat until
  // the owner gives one.
  const seat = (u: SeedUser, role: string) =>
    by(s.owner, "PUT", `/v1/crm/seats/${u.userId}`, { role });
  const rep2 = await member(ctx, s.owner, s.companyId,
    `${tag}rep2@example.com`, "employee");
  const read = await member(ctx, s.owner, s.companyId,
    `${tag}read@example.com`, "employee");
  await seat(s.manager, "sales_rep");
  await seat(rep2, "sales_rep");
  await seat(read, "finance_read");
  return { ctx, s, other, off, rep: s.manager, rep2, read, none: s.employee,
    by };
}

/** The template of the world's company, chosen through the API. */
export async function useTemplate(w: CrmWorld, templateId: string,
  edits: unknown = null): Promise<void> {
  const r = await w.by(w.s.owner, "PUT", "/v1/crm/settings",
    { templateId, edits });
  if (r.status !== 200) throw new Error(`settings ${r.status} ${r.text}`);
}

export const code = (r: { body: any }): string | undefined =>
  r.body?.error?.code;
