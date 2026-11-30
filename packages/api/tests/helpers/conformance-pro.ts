import type { Hitter } from "./api-flow";

/** One successful call to each PRO share portal route, and refusals. */
export async function proFlow(hit: Hitter, o: { owner: string; c: string })
  : Promise<void> {
  const made = await hit("createProCase", o.owner, o.c, {}, {
    paperKind: "labour-card", requestType: "Renew a labour card",
    holderName: "Sample Holder", request: "Renew before the end date.",
    neededBy: "2026-12-20" });
  const id = made.body.case.id as string;
  const t = made.body.token as string;
  await hit("listProCases", o.owner, o.c);
  await hit("getProPortal", null, null, { token: t });
  await hit("submitProQuotation", null, null, { token: t },
    { total: "1250.00", days: 10 });
  const inv = await hit("createProLink", o.owner, o.c, { id },
    { scope: "invoice" });
  await hit("submitProInvoice", null, null, { token: inv.body.token },
    { number: "INV-2041", total: "1250.00" });
  await hit("recordProPayment", o.owner, o.c, { id },
    { total: "1250.00", paidOn: "2026-12-05", method: "transfer" });
  await hit("getProCase", o.owner, o.c, { id });
  await hit("closeProCase", o.owner, o.c, { id });
  const other = await hit("createProCase", o.owner, o.c, {}, {
    paperKind: "visa", requestType: "Renew a visa" });
  await hit("revokeProLink", o.owner, o.c,
    { id: other.body.link.id as string });
  await hit("getProPortal", null, null, { token: other.body.token });
}
