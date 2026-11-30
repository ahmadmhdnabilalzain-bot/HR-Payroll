import { randomUUID } from "node:crypto";
import { join, type Hitter } from "./api-flow";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** A fictional employee who can sign in as the employee seat. */
export async function employeeSeat(hit: Hitter, owner: string, c: string,
  tag: string, extra: Record<string, string> = {})
  : Promise<{ id: string; token: string }> {
  const e = await hit("createEmployee", owner, c, {}, { number: `M-${tag}`,
    fullName: `Person ${tag}`, jobTitle: "Clerk", nationality: "IN",
    workerClass: "expat-full-time", joiningDate: "2024-01-01",
    labourPersonId: `0000000000${tag.padStart(4, "0")}`, ...extra });
  if (e.status !== 201) throw new Error(`createEmployee ${e.status}`);
  const j = await join(hit, owner, c, `msg-${tag}@example.com`,
    "employee", e.body.id);
  return { id: e.body.id, token: j.body.token };
}

/** One successful call to each route, and a refusal beside them. */
export async function messagingFlow(ctx: Ctx, hit: Hitter,
  o: { owner: string; c: string }): Promise<void> {
  const e = await employeeSeat(hit, o.owner, o.c, "7090");
  await hit("getMessagingOptIn", e.token, o.c);
  await hit("setMessagingOptIn", o.owner, o.c, {}, { optIn: false });
  await hit("setMessagingOptIn", e.token, o.c, {},
    { optIn: true, phone: "+971 50 000 0001" });
  await hit("getMessagingSettings", o.owner, o.c);
  await hit("putMessagingSettings", o.owner, o.c, {}, { expectedVersion: 0,
    channel: "demo", notices: { "payslip-ready": true },
    unreachable: ["0000"] });
  await hit("sendDemoMessage", e.token, o.c, {}, { key: randomUUID(),
    employeeId: e.id, kind: "test-notice" });
  await hit("sendDemoMessage", o.owner, o.c, {}, { key: randomUUID(),
    employeeId: e.id, kind: "test-notice" });
  await hit("listMessagingLog", o.owner, o.c);
  // Removal on request: off first (refused), then on for the flow.
  await hit("getPrivacyRemovalSettings", o.owner, o.c);
  await hit("createPrivacyRemoval", e.token, o.c, {},
    { employeeId: e.id, reason: "left-company" });
  ctx.deps.removalPolicy = async () => true;
  const r = await hit("createPrivacyRemoval", e.token, o.c, {},
    { employeeId: e.id, reason: "left-company" });
  await hit("listPrivacyRemovals", e.token, o.c);
  await hit("decidePrivacyRemoval", e.token, o.c, { id: r.body.id },
    { verdict: "sign" });
  await hit("decidePrivacyRemoval", o.owner, o.c, { id: r.body.id },
    { verdict: "sign" });
  delete ctx.deps.removalPolicy;
}
