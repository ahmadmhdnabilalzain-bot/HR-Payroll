import { fils } from "@payroll/engine";
import { count, money, text, type ExplainStep, type ExplainValue,
  type Explanation } from "../components/explain";
import { funnelOf, statsOf, type CampaignStats, type Funnel } from
  "./calc";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";

export const FUNNEL_KEYS = ["reached", "opened", "clicked", "captured",
  "inCrm", "qualified", "converted", "spend", "cpl"] as const;
export type FunnelKey = (typeof FUNNEL_KEYS)[number];

const m = (n: number): ExplainValue => money(fils(BigInt(n)));

/** Why cost per lead is not computed, in words; "" when it is. */
export function cplReason(say: Mkt["say"], f: Funnel): WordKey | "" {
  if (f.cpl !== null) return "";
  const noLead = f.captured <= 0;
  const noSpend = f.spend <= 0;
  return noLead && noSpend ? "led.cpl.neither"
    : noLead ? "led.cpl.nolead" : say === say ? "led.cpl.nospend" : "";
}

/** The working for one funnel tile: the contributing campaigns, a sum
 * check where the numbers add up, and what the figure leaves out. */
export function leadExplain(mkt: Mkt, key: FunnelKey): Explanation {
  const { say, w, crmLeads } = mkt;
  const f = funnelOf(w, crmLeads);
  const stats = w.campaigns.map((c) => ({ c,
    s: statsOf(w, c.id, crmLeads) }));
  const label = say(`led.t.${key}` as WordKey);
  const isMoney = key === "spend";
  const val = (n: number): ExplainValue => isMoney ? m(n)
    : count(n, say("led.ex.n", { n }));
  const base = {
    id: `mkt-led-${key}`, title: label, subject: say("core.tab.leads"),
    scope: say("led.ex.scope"),
    rules: [{ text: say(key === "inCrm" || key === "qualified" ||
      key === "converted" ? "led.ex.rule.crm" : "led.ex.rule.sum"),
    status: "convention" as const, statusLabel: null,
    citation: say("led.ex.cite") }],
  };
  if (key === "cpl") {
    const why = cplReason(say, f);
    return { ...base, rules: [{ text: say("led.ex.rule.cpl"),
      status: "convention", statusLabel: null,
      citation: say("led.ex.cite") }],
    summary: say("led.ex.sum.cpl"),
    result: { label, value: f.cpl === null
      ? text(say("core.notComputed")) : m(f.cpl) },
    inputs: [{ label: say("led.ex.spendIn"), value: m(f.spend),
      from: say("led.ex.from") },
    { label: say("led.ex.leadsIn"), value: count(f.captured,
      say("led.ex.n", { n: f.captured })), from: say("led.ex.from") }],
    steps: [{ text: say("led.ex.spendIn"), value: m(f.spend) },
      { text: say("led.ex.leadsIn"), value: count(f.captured,
        say("led.ex.n", { n: f.captured })) },
      why === "" || f.cpl !== null
        ? { text: say("led.ex.divide"), value: m(f.cpl ?? 0) }
        : { text: say(why) }],
    notComputed: [why === "" ? say("led.ex.left.spend") : say(why),
      say("led.ex.left.spend")] };
  }
  const left = key === "spend" ? "led.ex.left.spend"
    : key === "inCrm" || key === "qualified" || key === "converted"
      ? "led.ex.left.crm" : "led.ex.left.demo";
  let steps: ExplainStep[];
  if (key === "inCrm") {
    const known = (x: { crm: string; leadId: string }): boolean =>
      x.crm === "linked" && x.leadId !== "" &&
      crmLeads[x.leadId] !== undefined;
    const a = w.submissions.filter(known).length;
    const b = w.registrations.filter(known).length;
    steps = [{ text: say("led.ex.subs"), value: val(a), op: "add" },
      { text: say("led.ex.regs"), value: val(b), op: "add" },
      { text: say("led.ex.total"), value: val(f.inCrm), op: "total" }];
  } else {
    steps = lines(mkt, key, stats.map((x) => ({ name: mkt.name(x.c),
      n: pick(mkt, key, x.s, x.c.id) })), pickTotal(f, key), val);
  }
  const value = pickTotal(f, key);
  return { ...base, summary: say(`led.ex.sum.${key}` as WordKey),
    result: { label, value: val(value) },
    inputs: [{ label: say("led.ex.campsIn"), value: count(stats.length,
      say("led.ex.camps", { n: stats.length })),
    from: say("led.ex.from") }],
    steps, notComputed: [say(left)] };
}

function pickTotal(f: Funnel, key: FunnelKey): number {
  return key === "cpl" ? 0 : f[key] ?? 0;
}

/** One campaign's share of a funnel figure. */
function pick(mkt: Mkt, key: FunnelKey, s: CampaignStats, id: string):
  number {
  switch (key) {
    case "reached": return s.delivered + s.reach;
    case "opened": return s.opened;
    case "clicked": return s.clicked + mkt.w.posts
      .filter((p) => p.campaignId === id)
      .reduce((a, p) => a + p.clicks, 0);
    case "captured": return s.captured;
    case "qualified": return s.qualified;
    case "converted": return s.converted;
    case "spend": return s.spend;
    default: return 0;
  }
}

/** Campaign lines, a remainder line when something is not tied to a
 * campaign, and a total that equals the figure on the tile. */
function lines(mkt: Mkt, key: FunnelKey,
  rows: { name: string; n: number }[], total: number,
  val: (n: number) => ExplainValue): ExplainStep[] {
  const { say } = mkt;
  if (rows.length === 0) return [{ text: say("led.ex.none") }];
  const shown = rows.some((r) => r.n > 0) ? rows.filter((r) => r.n > 0)
    : rows;
  const sum = rows.reduce((a, r) => a + r.n, 0);
  const out: ExplainStep[] = shown.map((r) => ({ text: r.name,
    value: val(r.n), op: "add" as const }));
  if (total !== sum) {
    out.push({ text: say("led.ex.other"), value: val(total - sum),
      op: "add" });
  }
  void key;
  out.push({ text: say("led.ex.total"), value: val(total), op: "total" });
  return out;
}
