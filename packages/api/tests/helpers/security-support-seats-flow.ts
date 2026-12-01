import { mfaToken, type Hitter } from "./api-flow";
import { PASSWORD, type makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/**
 * Happy-path calls for the support seat routes (conformance). The
 * flow makes its own company (its owner grants no seat itself: the
 * grant needs an HR user), so it runs before the main company exists.
 */
export async function securitySupportSeatsFlow(ctx: Ctx, hit: Hitter):
  Promise<void> {
  const su = await hit("signup", null, null, {}, { companyName:
    "Support Conf LLC", email: "support-conf@example.com", password:
    PASSWORD, displayName: "Support Owner" });
  const c = su.body.memberships[0].companyId as string;
  const owner = await mfaToken(ctx, hit, su.body.token,
    "support-conf@example.com");
  const inv = await hit("inviteUser", owner, c, {}, { email:
    "support-hr@example.com", role: "hr" });
  const acc = await hit("acceptInvite", null, null, {}, { setupToken:
    inv.body.setupToken, password: PASSWORD, displayName: "Support HR" });
  const hr = await mfaToken(ctx, hit, acc.body.token,
    "support-hr@example.com");
  const now = ctx.clock.now.getTime();
  const seat = await hit("grantSupportSeat", hr, c, {}, {
    scopes: ["reports-read", "helpdesk-read", "setup-read"],
    fromIso: new Date(now - HOUR).toISOString(),
    toIso: new Date(now + 7 * DAY).toISOString(),
    reason: "Conformance check", supportName: "Conformance Support",
    supportEmail: "support-conf-staff@example.com" });
  const id = seat.body.id as string;
  await hit("listSupportSeats", owner, c);
  await hit("attemptSupportOpen", hr, c, { id }, { scope: "reports-read",
    routeId: "ledgerBalanceSheet" });
  await hit("revokeSupportSeat", hr, c, { id });
  await hit("listSupportAccessLog", owner, c);
}
