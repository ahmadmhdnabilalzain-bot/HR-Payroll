import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { count, Explainable, money, text, type Explanation }
  from "../components/explain";
import { Amt, DemoNote, mktHref, Page, Tabs } from "./bits";
import { consentOf, eventCounts, funnelOf, type Funnel } from "./calc";
import { perfHref } from "./PerfBits";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import p from "./marketing-performance.module.css";

const STEPS: readonly WordKey[] = ["ovw.s1", "ovw.s2", "ovw.s3",
  "ovw.s4", "ovw.s5"];
const FUNNEL = ["reached", "opened", "clicked", "captured", "inCrm",
  "qualified", "converted"] as const;

interface Tile { key: string; label: string; value: ReactNode;
  rest: string[]; note: ReactNode }

/** The latest consent line per person and channel. */
function consentCounts(m: Mkt): { ok: number; out: number } {
  const seen = new Set<string>();
  let ok = 0;
  let out = 0;
  for (const c of m.w.consents) {
    const k = `${c.channel}:${c.key}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const r = consentOf(m.w.consents, c.key, c.channel);
    if (r === "recorded") ok += 1;
    else if (r === "opted-out") out += 1;
  }
  return { ok, out };
}

function explainOf(m: Mkt, id: string, title: string, summary: string,
  result: Explanation["result"]["value"], steps: Explanation["steps"],
  gaps: string[]): Explanation {
  const { say } = m;
  return { id, title, subject: say("core.tab.home"), summary,
    result: { label: title, value: result },
    inputs: [{ label: title, value: text(say("core.demo.note")),
      from: say("ovw.ex.from") }],
    rules: [{ text: say("ovw.ex.rule"), status: "convention",
      statusLabel: null, citation: say("ovw.ex.from") }],
    steps, notComputed: gaps, scope: say("ovw.ex.scope") };
}

function funnelText(m: Mkt, f: Funnel): string {
  return FUNNEL.map((k) => `${m.say(`ovw.f.${k}` as WordKey)}: ${f[k]}`)
    .join(", ");
}

function FunnelBar(q: { m: Mkt; f: Funnel }) {
  const { m, f } = q;
  const top = Math.max(1, f.reached, f.opened, f.clicked, f.captured);
  const ex = explainOf(m, "mkt-ovw-funnel", m.say("ovw.f.title"),
    m.say("ovw.ex.funnelSummary"), count(f.converted, String(f.converted)),
    FUNNEL.map((k) => ({ text: m.say("ovw.ex.stepFunnel", { label:
      m.say(`ovw.f.${k}` as WordKey), n: f[k] }) })), []);
  return (
    <section aria-labelledby="mkt-ovw-fh">
      <h2 id="mkt-ovw-fh" className={s.h2}>
        <Explainable explanation={ex}>{m.say("ovw.f.title")}
        </Explainable></h2>
      <ol className={p.funnel} aria-label={m.say("ovw.f.alt",
        { text: funnelText(m, f) })}>
        {FUNNEL.map((k) => (
          <li key={k}>
            <span>{m.say(`ovw.f.${k}` as WordKey)}</span>
            <span className={p.bar} aria-hidden="true">
              <span className={p.barFill} style={{ inlineSize:
                `${Math.min(100, Math.round(f[k] * 100 / top))}%` }} />
            </span>
            <strong>{f[k]}</strong>
          </li>))}
      </ol>
    </section>
  );
}

/** The front page: figures that matter, each one a link. */
export function Overview(q: { mkt: Mkt; rest: string[] }) {
  const m = q.mkt;
  const { say, w } = m;
  const f = funnelOf(w, m.crmLeads);
  const camps = w.campaigns;
  const touched = (c: { id: string; owner: string }): boolean =>
    c.owner === m.me || w.history.some((h) => h.recordKind ===
      "campaign" && h.recordId === c.id && h.by === m.me &&
      (h.kind === "created" || h.kind === "edited" ||
      h.kind === "submitted"));
  const waiting = camps.filter((c) => c.state === "waiting" &&
    (!m.canManage || !touched(c))).length;
  const declined = camps.filter((c) => c.state === "draft" &&
    c.declineNote !== "");
  const next = w.events.filter((e) => e.date >= m.today &&
    e.state !== "cancelled" && e.state !== "held")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(
      `${b.date}${b.time}`))[0];
  const ec = next === undefined ? undefined
    : eventCounts(next, w.registrations);
  const clicks = w.links.reduce((a, l) => a + l.clicks, 0);
  const cons = consentCounts(m);
  const spendN = w.spends.length;
  const cplWhy = f.captured === 0 ? say("ovw.why.noLead")
    : say("ovw.why.noSpend");
  const cplEx = explainOf(m, "mkt-ovw-cpl", say("ovw.t.cpl"),
    say("ovw.ex.cplSummary"), f.cpl === null
      ? text(say("core.notComputed")) : money(fils(BigInt(f.cpl))),
    [f.cpl === null ? { text: cplWhy } : { text: say("ovw.ex.stepCpl",
      { spend: m.money(f.spend), n: f.captured }) }],
    f.cpl === null ? [cplWhy] : [say("ovw.ex.left")]);
  const leadEx = explainOf(m, "mkt-ovw-leads", say("ovw.ex.leads"),
    say("ovw.ex.leadsSummary"), count(f.captured, String(f.captured)),
    [{ text: say("ovw.ex.captured", { n: f.captured }) }], []);
  const spendEx = explainOf(m, "mkt-ovw-spend", say("ovw.t.spend"),
    say("ovw.ex.spendSummary"), money(fils(BigInt(f.spend))),
    [{ text: say("ovw.ex.stepSpend", { n: spendN }) }],
    [say("ovw.ex.left")]);
  const tiles: Tile[] = [
    { key: "waiting", label: say("ovw.t.waiting"), value: waiting,
      rest: ["campaigns"], note: say(m.canManage ? "ovw.n.waitingMgr"
        : "ovw.n.waitingAll") },
    { key: "scheduled", label: say("ovw.t.scheduled"), value:
      camps.filter((c) => c.state === "scheduled").length,
    rest: ["campaigns"], note: say("ovw.n.scheduled") },
    { key: "sent", label: say("ovw.t.sent"), value:
      camps.filter((c) => c.state === "sent").length,
    rest: ["campaigns"], note: say("ovw.n.sent") },
    { key: "leads", label: say("ovw.t.leads"), value:
      <Explainable explanation={leadEx}>{f.captured}</Explainable>,
    rest: ["leads"], note: say("ovw.n.leads") },
    { key: "cpl", label: say("ovw.t.cpl"), value:
      <Explainable explanation={cplEx}>{f.cpl === null
        ? say("core.notComputed") : <Amt n={f.cpl} />}</Explainable>,
    rest: ["campaigns"], note: f.cpl === null ? cplWhy
      : say("ovw.n.cpl") },
    { key: "spend", label: say("ovw.t.spend"), value:
      <Explainable explanation={spendEx}><Amt n={f.spend} />
      </Explainable>, rest: ["campaigns"], note: say("ovw.n.spend") },
    { key: "event", label: say("ovw.t.event"), value: next === undefined
      ? say("core.none") : m.title(next), rest: ["events"],
    note: next === undefined || ec === undefined ? say("ovw.n.noEvent")
      : say("ovw.n.event", { day: m.day(next.date), reg: ec.registered,
        wait: ec.waitlist }) },
    { key: "attention", label: say("ovw.t.attention"), value:
      declined.length, rest: ["campaigns"], note: say("ovw.n.attention") },
    { key: "clicks", label: say("ovw.t.clicks"), value: clicks,
      rest: ["links"], note: say("ovw.n.clicks") },
    { key: "consent", label: say("ovw.t.consent"), value: cons.ok,
      rest: ["audiences"], note: say("ovw.n.consent",
        { ok: cons.ok, out: cons.out }) },
  ];
  return (
    <Page title={say("core.tab.home")}>
      <Tabs at="" />
      <p className={s.muted}>{say("ovw.intro")}</p>
      <ul className={s.tiles}>
        {tiles.map((t) => (
          <li key={t.key} className={s.tile}>
            <a href={mktHref(...t.rest)}>{t.label}</a>
            <span className={s.tileNum}>{t.value}</span>
            <span className={s.muted}>{t.note}</span>
          </li>))}
      </ul>
      <section aria-labelledby="mkt-ovw-ah">
        <h2 id="mkt-ovw-ah" className={s.h2}>{say("ovw.attn.title")}</h2>
        {declined.length === 0 ? <p className={s.muted}>
          {say("ovw.attn.none")}</p> : <ul className={s.list}>
          {declined.map((c) => (
            <li key={c.id} className={s.item}>
              <span className={s.itemMain}>
                <a href={mktHref("campaigns", c.id)}>{m.name(c)}</a>
                <span className={s.when}>{c.declineNote === ""
                  ? say("ovw.attn.noNote") : say("ovw.attn.note",
                    { note: c.declineNote })}</span>
              </span>
            </li>))}
        </ul>}
      </section>
      <FunnelBar m={m} f={f} />
      <a className={p.link} href={perfHref()}>{say("ovw.perf")}</a>
      <h2 className={s.h2}>{say("ovw.s.title")}</h2>
      <ol className={s.steps}>
        {STEPS.map((k) => <li key={k}>{say(k)}</li>)}
      </ol>
      <p className={s.muted}>{say("ovw.access", { access:
        say(`core.access.${m.access}` as WordKey) })}</p>
      {m.crmOn ? null : <p className={s.honest}>{say("ovw.crmOff")}</p>}
      <DemoNote />
    </Page>
  );
}
