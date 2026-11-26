import { count, idOf, tokenOf, type SeedCtx, type SeedStep } from "../context";

/** Fictional candidates; any match with a real person is chance. */
const CANDIDATES = [
  { fullName: "Layla Mansour", source: "referral", stage: "offer",
    email: "layla.mansour@candidates.test" },
  { fullName: "Arvind Shetty", source: "job-board", stage: "interview",
    email: "arvind.shetty@candidates.test" },
  { fullName: "Chloe Bennett", source: "website", stage: "screening",
    email: "chloe.bennett@candidates.test" },
  { fullName: "Hassan Al Amiri", source: "agency", stage: "rejected",
    email: "hassan.alamiri@candidates.test" },
] as const;

const OFFER_SALARY = [
  { code: "basic", label: "Basic salary", labelAr: "الراتب الأساسي",
    amount: "9500.00", sifBucket: "fixed" },
  { code: "housing", label: "Housing allowance", labelAr: "بدل سكن",
    amount: "3800.00", sifBucket: "housing" },
];

async function pipeline(ctx: SeedCtx, hr: string, req: string)
  : Promise<void> {
  for (const c of CANDIDATES) {
    const cand = await ctx.api.call("createCandidate", hr, ctx.company,
      { body: { fullName: c.fullName, email: c.email, source: c.source } });
    const a = await ctx.api.call("createApplication", hr, ctx.company,
      { body: { requisitionId: req, candidateId: cand.id } });
    ctx.ids.set(`app-${c.stage}`, a.id);
    if (c.stage === "interview") {
      await ctx.api.call("scheduleInterview", hr, ctx.company, { params:
        { id: a.id }, body: { startsAt: "2026-11-10T06:00:00.000Z",
        endsAt: "2026-11-10T07:00:00.000Z",
        interviewerUserIds: [ctx.logins.hr!.userId] } });
    }
    if (c.stage === "offer") {
      await ctx.api.call("submitScorecard", hr, ctx.company, { params:
        { id: a.id }, body: { recommendation: "strong-yes", criteria: [
          { key: "skills", rating: 5, note: "Strong IFRS knowledge" }] },
        allow: [200, 201] });
    }
    await ctx.api.call("moveApplicationStage", hr, ctx.company, { params:
      { id: a.id }, body: { stage: c.stage === "interview" ? "interview"
        : c.stage } });
    count(ctx, "candidates");
  }
}

/** A requisition (approved by the second owner) and four candidates. */
export const hiringStep: SeedStep = {
  name: "hiring", at: "2026-09-03T08:00:00.000Z",
  async run(ctx) {
    const hr = tokenOf(ctx, "hr");
    const r = await ctx.api.call("createRequisition", hr, ctx.company,
      { body: { title: "Accountant", headcount: 2 } });
    await ctx.api.call("decideRequisition", tokenOf(ctx, "approver"),
      ctx.company, { params: { id: r.id }, body: { approve: true } });
    await pipeline(ctx, hr, r.id);
  },
};

/** The offer: approved, accepted; the hire starts 15 December. */
export const offerStep: SeedStep = {
  name: "offer", at: "2026-10-10T06:00:00.000Z",
  async run(ctx) {
    const hr = tokenOf(ctx, "hr");
    const o = await ctx.api.call("createOffer", hr, ctx.company, { body: {
      applicationId: idOf(ctx, "app-offer"), jobTitle: "Accountant",
      startDate: "2026-12-15", probationMonths: 6, contractNoticeDays: 30,
      salary: OFFER_SALARY } });
    await ctx.api.call("decideOffer", tokenOf(ctx, "approver"),
      ctx.company, { params: { id: o.id }, body: { approve: true } });
    await ctx.api.call("recordOfferResponse", hr, ctx.company, { params:
      { id: o.id }, body: { accepted: true, respondedOn: "2026-10-10" } });
    ctx.ids.set("offer", o.id);
  },
};

/** Hire from the offer: an employee and their onboarding tasks. */
export const hireStep: SeedStep = {
  name: "hire", at: "2026-11-02T06:00:00.000Z",
  async run(ctx) {
    const h = await ctx.api.call("hireFromOffer", tokenOf(ctx, "hr"),
      ctx.company, { params: { id: idOf(ctx, "offer") }, body: {
        number: "DC-0049", nationality: "JO",
        workerClass: "expat-full-time" } });
    ctx.ids.set("hire", h.employee.id);
    count(ctx, "hires");
  },
};
