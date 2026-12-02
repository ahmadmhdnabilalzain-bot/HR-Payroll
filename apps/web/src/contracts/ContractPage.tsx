import { useState, type ReactNode } from "react";
import { hrefOf, navigate } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { Card, Timeline } from "../ui/kit";
import { FileText } from "../ui/kit/icons";
import { useToast } from "../ui/Toast";
import { Attachments, Links } from "./Attach";
import { Amt, AmountInput, Block, Chip, crumb, Page, Rules, SignNote,
  WhyLine } from "./Bits";
import { clauseOf, templateOf } from "./clauses";
import { endOfTerm, noticeDate, renewalDefault } from "./dates";
import { countExplain } from "./explain";
import { ObPanel } from "./ObPanel";
import { reasonOk } from "./plan";
import { Steps } from "./Steps";
import type { Contracts } from "./useContracts";
import { plainAmt, tryAmt } from "./util";
import type { WordKey } from "./words";
import { contractOf, remindersOf, renewedFrom, renewedTo }
  from "./world";
import s from "./contracts.module.css";

const TABS = ["details", "steps", "obligations", "documents", "links",
  "history"] as const;
type Tab = (typeof TABS)[number];
const isTab = (t: string | undefined): t is Tab =>
  (TABS as readonly string[]).includes(t ?? "");

function Renew(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say } = c;
  const k = contractOf(c.st, p.id)!;
  const toast = useToast();
  const [start, setStart] = useState(renewalDefault(k.endOn));
  const [months, setMonths] = useState(String(k.months));
  const [amt, setAmt] = useState(k.value === null ? "" : plainAmt(k.value));
  const m = /^\d{1,3}$/.test(months.trim()) ? Number(months) : 0;
  const value = k.kind === "employee" || amt.trim() === "" ? null
    : tryAmt(amt);
  const bad = k.kind !== "employee" && amt.trim() !== "" && value === null;
  const ok = !bad && m >= 1 && start > k.startOn;
  const go = (): void => {
    if (!ok) return;
    const id = `con-${c.st.next.contract}`;
    c.act({ type: "con-renew", id: k.id, startOn: start, months: m, value,
      by: c.me, on: c.today });
    toast.show(say("ren.done"));
    navigate("contracts", "contract", id);
  };
  return (
    <Block id="ren-title" title={say("ren.title")}>
      <p className={s.muted}>{say("ren.body")}</p>
      <div className={s.grid2}>
        <label className={s.field}>{say("ren.start")}
          <input type="date" value={start} dir="ltr" onChange={(e) =>
            setStart(e.target.value)} /></label>
        <label className={s.field}>{say("ren.months")}
          <input value={months} inputMode="numeric" dir="ltr"
            onChange={(e) => setMonths(e.target.value)} /></label>
      </div>
      {k.kind !== "employee" && <AmountInput label={say("form.value")}
        value={amt} onChange={setAmt} placeholder="0.00" />}
      {ok && <p className={s.muted}>{say("ren.ends", { day:
        c.day(endOfTerm(start, m)) })}</p>}
      <WhyLine why={bad ? "value" : null} say={say} />
      <div className={s.actions}>
        <button type="button" className={buttonClass("primary")}
          disabled={!ok} onClick={go}>{say("ren.go")}</button>
      </div>
    </Block>
  );
}

function End(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say } = c;
  const toast = useToast();
  const [why, setWhy] = useState("");
  return (
    <Block id="end-title" title={say("end.title")}>
      <p className={s.muted}>{say("end.body")}</p>
      <label className={s.field}>{say("end.reason")}
        <input value={why} onChange={(e) => setWhy(e.target.value)} />
      </label>
      <div className={s.actions}>
        <button type="button" className={buttonClass("secondary")}
          disabled={!reasonOk(why)}
          onClick={() => { c.act({ type: "con-end", id: p.id, reason: why,
            by: c.me, on: c.today }); toast.show(say("end.done")); }}>
          {say("end.go")}</button>
      </div>
    </Block>
  );
}

function Details(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say, st } = c;
  const k = contractOf(st, p.id)!;
  const from = renewedFrom(st, k), to = renewedTo(st, k);
  const tpl = templateOf(k.templateId);
  const rem = remindersOf(k, c.today, st.settings);
  const row = (key: WordKey, v: ReactNode): ReactNode => (
    <><dt>{say(key)}</dt><dd>{v}</dd></>);
  return (
    <>
      <Card pad="md"><dl className={s.facts}>
        {row("form.kind", say(`kind.${k.kind}` as WordKey))}
        {row("form.own", c.own(k))}
        {row("form.counterparty", k.counterparty)}
        {row("form.owner", c.who(k.ownerId))}
        {row("form.start", c.day(k.startOn))}
        {row("form.end", c.day(k.endOn))}
        {row("con.term", say("con.termMonths", { n: k.months }))}
        {row("form.auto", say(k.autoRenew ? "con.yes" : "con.no"))}
        {row("form.renewalOn", k.renewalOn === "" ? say("con.none")
          : c.day(k.renewalOn))}
        {row("form.notice", say("con.noticeDays", { n: k.noticeDays }))}
        {row("con.noticeDate", c.day(noticeDate(k.endOn, k.noticeDays)))}
        {row("form.value", k.value === null ? say("con.none")
          : <Amt n={k.value} />)}
        {row("form.template", tpl === undefined ? say("con.none")
          : tpl.title[c.lang])}
        {row("con.version", String(k.version))}
        {from !== undefined && row("con.renewedFrom", <a href={hrefOf(
          "contracts", "contract", from.id)}>{from.ref}</a>)}
        {to !== undefined && row("con.renewedTo", <a href={hrefOf(
          "contracts", "contract", to.id)}>{to.ref}</a>)}
        {k.reason !== "" && row("con.reason", k.reason)}
        {k.note !== "" && row("form.note", k.note)}
      </dl></Card>
      <Block id="con-clauses" title={say("con.clauses")}>
      <p className={s.muted}>{say("lib.note")}</p>
      <ul className={s.checks}>
        {k.clauseIds.map((x) => <li key={x}>{clauseOf(x)?.title[c.lang]
          ?? x}</li>)}
        {k.clauseIds.length === 0 && <li>{say("con.none")}</li>}
      </ul>
      </Block>
      <Block id="con-reminders" title={say("con.reminders")}>
      <ul className={s.checks}>
        {rem.length === 0 && <li>{say("con.noReminders")}</li>}
        {rem.map((r) => <li key={r.kind}>{say(r.kind === "expiry"
          ? "con.remindEnd" : "con.remindNotice", { on: c.day(r.on),
          due: c.day(r.due) })}</li>)}
      </ul>
      </Block>
    </>
  );
}

function History(p: { c: Contracts; id: string }) {
  const { c } = p;
  const rows = c.st.history.filter((h) => h.contractId === p.id).reverse();
  return (
    <Card pad="md">
      <Timeline label={c.say("sec.history")} items={rows.map((h) => ({
        id: h.id, date: c.day(h.on),
        title: c.say(`hist.${h.kind}` as WordKey), icon: FileText,
        informational: true,
        ...(h.note !== "" ? { body: h.note } : {}),
        meta: c.say("hist.line", { who: c.who(h.by), day: c.day(h.on) }),
      }))} />
    </Card>
  );
}

/** `#/contracts/contract/<id>[/<section>]`: one contract, in sections. */
export function ContractPage(p: { c: Contracts; id: string;
  section?: string }) {
  const { c } = p;
  const { say, st } = c;
  const k = contractOf(st, p.id);
  const tab: Tab = isTab(p.section) ? p.section : "details";
  const readable = k !== undefined && c.list.some((x) => x.id === k.id);
  if (k === undefined || !readable) {
    return <Page title={say("con.gone")}>
      {crumb(c, "reg.back", ["register"])}
      <p className={s.muted}>{say("con.goneBody")}</p></Page>;
  }
  const stt = c.status(k);
  const edit = c.canWork && (k.stored === "draft" || k.stored ===
    "declined");
  const at = (t: Tab): string => hrefOf("contracts", "contract", k.id,
    ...(t === "details" ? [] : [t]));
  return (
    <Page title={`${k.ref} ${c.title(k)}`}>
      {crumb(c, "reg.back", ["register"])}
      <div className={s.head}>
        <Chip state={stt} label={say(`st.${stt}` as WordKey)} />
        <span className={s.muted}>{k.counterparty}</span>
      </div>
      <Rules say={say} ex={countExplain({ say, id: `contract:${k.id}`,
        title: say("con.explain"), subject: k.ref,
        summary: say("con.explainSummary"), items: [
          say("con.explainStatus", { st: say(`st.${stt}` as WordKey) }),
          say("con.explainEnd", { day: c.day(k.endOn) }),
          say("con.explainNotice", { day: c.day(noticeDate(k.endOn,
            k.noticeDays)) })], rules: ["x.r.status", "x.r.term",
          "x.r.nopost"], inputs: [{ label: say("x.today"),
          value: c.day(c.today) }] })} />
      <nav aria-label={say("con.sections")}>
        <ul className={s.tabs}>
          {TABS.map((t) => (
            <li key={t}><a href={at(t)} aria-current={t === tab ? "page"
              : undefined}>{say(`sec.${t}` as WordKey)}</a></li>))}
        </ul>
      </nav>
      {edit && tab === "details" && <div className={s.actions}>
        <a className={buttonClass("primary")} href={hrefOf("contracts",
          "contract", k.id, "edit")}>{say("con.edit")}</a></div>}
      {tab === "details" && <Details c={c} id={k.id} />}
      {tab === "details" && c.canWork && k.stored === "signed-off" && <>
        <Renew c={c} id={k.id} /><End c={c} id={k.id} /></>}
      {tab === "steps" && <Steps c={c} id={k.id} />}
      {tab === "obligations" && <ObPanel c={c} id={k.id} />}
      {tab === "documents" && <Attachments c={c} id={k.id} />}
      {tab === "links" && <Links c={c} id={k.id} />}
      {tab === "history" && <History c={c} id={k.id} />}
      {tab === "steps" && <SignNote say={say} />}
    </Page>
  );
}
