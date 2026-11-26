import {
  count,
  idOf,
  tokenOf,
  type LoginName,
  type SeedStep,
} from "../context";

const PROFILE = { workMode: "hybrid", geofenceMode: "off",
  workSiteIds: [], wfhTracked: true, shiftWorker: false };

/**
 * Work-from-home tracking switched on after notice; the employee
 * login consents, the manager login declines. No activity or
 * location data is seeded (fake consent records only).
 */
export const wfhStep: SeedStep = {
  name: "wfh", at: "2026-11-01T10:00:00.000Z",
  async run(ctx) {
    const owner = tokenOf(ctx, "owner");
    await ctx.api.call("updateWfhSettings", owner, ctx.company, { body: {
      retentionDays: 30, impactAssessment: { done: true,
        date: "2026-10-30" } } });
    const n = await ctx.api.call("publishWfhNotice", owner, ctx.company,
      { body: {} });
    await ctx.api.call("updateWfhSettings", owner, ctx.company,
      { body: { enabled: true } });
    const who: [LoginName, "granted" | "declined"][] = [
      ["employee", "granted"], ["manager", "declined"]];
    for (const [name, decision] of who) {
      const id = idOf(ctx, ctx.logins[name]!.employeeId!);
      await ctx.api.call("updateTimeProfile", owner, ctx.company,
        { params: { id }, body: PROFILE });
      await ctx.api.call("recordWfhConsent", tokenOf(ctx, name),
        ctx.company, { body: { noticeVersion: n.version, decision } });
      count(ctx, `wfh.${decision}`);
    }
  },
};

/** Email notifications on (delivered to the in-memory demo outbox). */
export const channelsStep: SeedStep = {
  name: "channels", at: "2026-09-01T11:00:00.000Z",
  async run(ctx) {
    const owner = tokenOf(ctx, "owner");
    const s = await ctx.api.call("getChannelSettings", owner, ctx.company);
    await ctx.api.call("putChannelSettings", owner, ctx.company, { body: {
      whatsappEnabled: s.whatsappEnabled,
      whatsappApprovals: s.whatsappApprovals,
      whatsappDailyCap: s.whatsappDailyCap,
      whatsappHourlyPerUser: s.whatsappHourlyPerUser, emailEnabled: true,
      expectedVersion: s.version } });
  },
};
