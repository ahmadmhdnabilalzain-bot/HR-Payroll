import {
  type IpAllowListBody,
  type IpCheckRequest,
  type IpCheckResponse,
} from "@payroll/contract";
import type { AppDeps } from "../deps";
import { auditFor } from "../audit/hr-audit";
import { ApiError } from "../http/errors";
import { register, Refuse, type App, type ReqCtx } from "../http/context";
import { checkAddress } from "../security/ip-allowlist";
import { ipGateDecision } from "../security/ip-gate";
import { validateIpSave } from "../security/ip-save";
import { loadIpAllowList, saveIpAllowList } from "../security/ip-store";

const ENTITY = "security-ip";

/**
 * Sign-in network list. Every change and every refusal is audited. The
 * audit data holds words, counts and error codes only: never a range,
 * a label or an address.
 */
export function registerIpAllowListRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getIpAllowList", getList);
  register(app, deps, "putIpAllowList", putList);
  register(app, deps, "checkIpAllowList", checkList);
}

async function getList(ctx: ReqCtx) {
  return loadIpAllowList(ctx.tx, ctx.tenant!.companyId);
}

async function putList(ctx: ReqCtx<IpAllowListBody>) {
  const companyId = ctx.tenant!.companyId;
  // The saving admin's own address must stay inside an enabled list.
  const decision = validateIpSave(ctx.body, ctx.clientIp);
  if (!decision.ok) {
    await auditFor(ctx, ENTITY, "security.ip-list-save-refused",
      companyId, { errorCode: decision.code });
    return new Refuse(new ApiError(decision.code, decision.message));
  }
  const saved = await saveIpAllowList(ctx.tx, companyId, ctx.user!.id,
    ctx.deps.now().toISOString(), ctx.body);
  await auditFor(ctx, ENTITY, "security.ip-list-saved", companyId, {
    status: saved.enabled ? "on" : "off",
    count: saved.entries.length,
    version: saved.version,
  });
  return saved;
}

async function checkList(ctx: ReqCtx<IpCheckRequest>):
  Promise<IpCheckResponse> {
  const companyId = ctx.tenant!.companyId;
  const list = await loadIpAllowList(ctx.tx, companyId);
  const address = ctx.body.address;
  const allowed = ipGateDecision(list, address).allowed;
  const { matchedLabel } = checkAddress(list, address);
  if (!allowed) {
    await auditFor(ctx, ENTITY, "security.ip-check-refused", companyId);
  }
  return { allowed, address, matchedLabel: allowed ? matchedLabel : null };
}
