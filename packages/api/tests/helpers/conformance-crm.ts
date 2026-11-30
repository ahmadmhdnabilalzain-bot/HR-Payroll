import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string }) => Promise<Res>;

const lines = (unit: number) => [{ offerType: "cement",
  description: "Setup", qtyMilli: 1000, unit, discountBp: 0 }];

/**
 * One successful call to each CRM route (the module is switched on for
 * the company by the caller). `owner` makes and `owner2` signs off.
 */
export async function crmFlow(hit: Hitter, owner: string, owner2: string,
  owner2Id: string, c: string): Promise<void> {
  const own = (id: string, p: Record<string, string> = {}, b?: unknown,
    q?: string) => hit(id, owner, c, p, b, q === undefined ? {}
    : { query: q });
  await own("getCrmSettings");
  await own("putCrmSettings", {}, { templateId: "trading", edits: null });
  await own("putCrmSeat", { userId: owner2Id }, { role: "sales_rep" });
  await own("listCrmSeats");
  const lead = (await own("createCrmLead", {}, { name: "Flow Lead",
    source: "website", offerType: "cement" })).body;
  await own("listCrmLeads");
  await own("getCrmLead", { id: lead.id });
  await own("updateCrmLead", { id: lead.id }, { state: "working" });
  const conv = (await own("convertCrmLead", { id: lead.id }, {
    opportunity: { value: 1_000_000, closeBy: "2026-09-01" } })).body;
  const co = (await own("createCrmCompany", {}, { name: "Flow Co" })).body;
  await own("listCrmCompanies");
  await own("updateCrmCompany", { id: co.id }, { city: "Dubai" });
  const ct = (await own("createCrmContact", {}, { name: "Flow Person",
    companyId: co.id })).body;
  await own("listCrmContacts");
  await own("updateCrmContact", { id: ct.id }, { title: "CEO" });
  const opp = (await own("createCrmOpportunity", {}, { name: "Flow Opp",
    offerType: "cement", value: 500_000, closeBy: "2026-09-01",
    companyId: co.id })).body.opportunity;
  await own("listCrmOpportunities");
  await own("getCrmOpportunity", { id: opp.id });
  await own("updateCrmOpportunity", { id: opp.id }, { note: "x" });
  await own("createCrmAttachment", {}, { kind: "specification",
    name: "spec.pdf", recordKind: "opportunity", recordId: opp.id });
  await own("moveCrmOpportunity", { id: opp.id }, { stage: "quoted" });
  const act = (await own("createCrmActivity", {}, { type: "task",
    subject: "Follow up", recordKind: "opportunity",
    recordId: opp.id })).body;
  await own("listCrmActivities");
  await own("updateCrmActivity", { id: act.id }, { done: true });
  await own("listCrmAttachments");
  await own("listCrmEvents");

  const oppId = conv.opportunity.id as string;
  const quote = async (unit: number) => (await own("createCrmQuote", {},
    { oppId, lines: lines(unit) })).body;
  const small = await quote(100_000);
  await own("listCrmQuotes");
  await own("getCrmQuote", { id: small.id });
  await own("reviseCrmQuote", { id: small.id }, { lines: lines(200_000) });
  await own("submitCrmQuote", { id: small.id }, {});
  await own("sendCrmQuote", { id: small.id }, {});
  await own("nudgeCrmQuote", { id: small.id }, {});
  await own("answerCrmQuote", { id: small.id }, { outcome: "accepted" });
  await own("convertCrmQuote", { id: small.id }, {});
  const big = await quote(20_000_000);
  await own("submitCrmQuote", { id: big.id }, {});
  await hit("signOffCrmQuote", owner2, c, { id: big.id }, {});
  const bigger = await quote(20_000_000);
  await own("submitCrmQuote", { id: bigger.id }, {});
  await hit("declineCrmQuote", owner2, c, { id: bigger.id },
    { reason: "Too thin" });
  await own("getCrmForecast");
  await own("listCrmRenewalsDue", {}, undefined, "?withinDays=30");
  await own("getCrmWinRate");
}
