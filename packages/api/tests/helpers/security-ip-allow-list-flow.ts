import { itSeat } from "./conformance-monitor";
import { PASSWORD, type makeApp } from "./test-app";
import { mfaToken, type Hitter } from "./api-flow";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/**
 * Happy-path calls for the IP allow-list routes (conformance). Its own
 * company, with an IT seat; the switch stays off, so no address is
 * refused.
 */
export async function securityIpAllowListFlow(ctx: Ctx, hit: Hitter):
  Promise<void> {
  const email = "ip-flow@example.com";
  const su = await hit("signup", null, null, {}, { companyName: "IP Flow LLC",
    email, password: PASSWORD, displayName: "Owner" });
  const c = su.body.memberships[0].companyId as string;
  const owner = await mfaToken(ctx, hit, su.body.token, email);
  const it = await itSeat(ctx, hit, owner, c, "it-flow@example.com");
  await hit("getIpAllowList", owner, c);
  await hit("putIpAllowList", it, c, {}, { enabled: false,
    entries: [{ cidr: "10.20.0.0/24", label: "Head office" }] });
  await hit("checkIpAllowList", it, c, {}, { address: "203.0.113.9" });
}
