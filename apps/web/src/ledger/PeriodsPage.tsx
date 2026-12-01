import type { PeriodStatus } from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { exportedLine } from "../gexport/periodLine";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader, StatusChip } from "../ui/kit/index";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Page, WhyLine } from "./bits";
import { closeBlocker } from "./derive";
import {
  LISTED_PERIODS,
  statusesOf,
  waitingAsks,
  type PeriodAsk,
} from "./periods";
import { RUN, useLedger, type LedgerApi } from "./sources";
import { whyNot } from "./state";
import { useSay, type Say, type WordKey } from "./words";
import s from "./ledger.module.css";
import ps from "./periods.module.css";

const NEXT: Record<PeriodStatus, readonly PeriodStatus[]> = {
  open: ["soft-closed"], "soft-closed": ["closed", "open"], closed: [] };

const monthName = (p: string, lang: "en" | "ar"): string =>
  formatDate(`${p}-01`, lang).replace(/^\d+\s/, "");

/** The General manager's answer to a waiting request. */
function Answer(p: { ask: PeriodAsk; api: LedgerApi; say: Say }) {
  const { ask, api, say } = p;
  const toast = useToast();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const sign = whyNot(api.s.ledgerLog, { kind: "period-decide",
    of: ask.seq, verdict: "sign", note: "", by: api.me, on: api.today });
  const no = whyNot(api.s.ledgerLog, { kind: "period-decide",
    of: ask.seq, verdict: "decline", note, by: api.me, on: api.today });
  if (!api.canDecide || ask.by === api.me) return null;
  if (declining) {
    return (
      <div className={s.field}>
        <label htmlFor={`pd-${ask.seq}`}>{say("p.declineWhy")}</label>
        <textarea id={`pd-${ask.seq}`} className={s.area} value={note}
          onChange={(e) => setNote(e.target.value)} />
        <div className={s.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={no !== null} onClick={() => {
              api.log({ kind: "period-decide", of: ask.seq,
                verdict: "decline", note });
              toast.show(say("p.declined"));
            }}>{say("draft.send")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setDeclining(false)}>
            {say("draft.cancel")}</button>
        </div>
        <WhyLine why={note === "" ? null : no} say={say} />
      </div>
    );
  }
  return (
    <div className={s.acts}>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setDeclining(true)}>{say("p.decline")}</button>
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={sign !== null} onClick={() => {
          api.log({ kind: "period-decide", of: ask.seq, verdict: "sign",
            note: "" });
          toast.show(say("p.signed"));
        }}>{say("p.signOff")}</button>
    </div>
  );
}

/** One month: its state, the next steps and any request waiting. */
function Month(p: { period: string; api: LedgerApi; say: Say }) {
  const { period, api, say } = p;
  const { lang } = useLocale();
  const toast = useToast();
  const [to, setTo] = useState<PeriodStatus | null>(null);
  const [reason, setReason] = useState("");
  const log = api.s.ledgerLog;
  const status = statusesOf(log)(period);
  const ask = waitingAsks(log).find((x) => x.period === period);
  const gm = api.d.employee(api.d.people.personas().gmId).name.en;
  const mayAsk = api.s.role === "hr" && api.canAct && ask === undefined;
  const tone = status === "closed" ? "positive" : "info";
  const draft = to === null ? null : whyNot(log, { kind: "period-ask",
    period, to, reason, posted: [], by: api.me, on: api.today });
  const block = to === null ? null
    : closeBlocker(api.ledger, period, to, RUN);
  return (
    <li className={ps.row}>
      <span className={s.itemMain}>
        <span className={s.link}>{monthName(period, lang)}</span>
        <StatusChip tone={tone}>{say(`status.${status}` as WordKey)}
        </StatusChip>
        {exportedLine(api.s.gexLog, period, lang) !== null && (
          <span className={s.note}>
            {exportedLine(api.s.gexLog, period, lang)}</span>)}
        {ask !== undefined && (
          <span className={s.note}>{say("p.waiting", { name: gm })}. {
            say("p.asked", { name: api.d.employee(ask.by).name.en,
              reason: ask.reason })}</span>)}
        {to !== null && (
          <span className={s.field}>
            <label htmlFor={`pr-${period}`}>{say("p.reason")}</label>
            <textarea id={`pr-${period}`} className={s.area}
              value={reason} onChange={(e) => setReason(e.target.value)} />
            <span className={s.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={draft !== null || block !== null}
                onClick={() => {
                  api.log({ kind: "period-ask", period, to, reason,
                    posted: api.posted() });
                  toast.show(say("p.sent", { name: gm }));
                  setTo(null);
                  setReason("");
                }}>{say("p.send")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setTo(null)}>
                {say("draft.cancel")}</button>
            </span>
            {block !== null && <span className={s.alert} role="alert">
              {say(`block.${block}` as WordKey)}</span>}
            <WhyLine why={reason === "" ? null : draft} say={say} />
          </span>)}
      </span>
      <span>
        {status === "closed" && ask === undefined && (
          <span className={s.note}>{say("p.final")}</span>)}
        {mayAsk && to === null && (
          <span className={s.acts}>
            {NEXT[status].map((n) => (
              <button key={n} type="button"
                className={`${b.btn} ${b.secondary}`}
                onClick={() => setTo(n)}>
                {say(`p.ask.${n}` as WordKey)}</button>))}
          </span>)}
        {ask !== undefined && <Answer ask={ask} api={api} say={say} />}
      </span>
    </li>
  );
}

/** `#/ledger/periods`: month locks, close requests and who signs. */
export function PeriodsPage() {
  const api = useLedger();
  const say = useSay();
  const { lang } = useLocale();
  const log = api.s.ledgerLog;
  const waiting = waitingAsks(log).length;
  const done = log.flatMap((e) => e.kind === "period-decide" ? [e] : []);
  return (
    <Page>
      <PageHead title={say("p.title")} lede={say("p.lede")}
        state={waiting > 0
          ? { word: say("state.waiting", { n: waiting }), tone: "warning" }
          : { word: say("state.upToDate"), tone: "success" }}
        crumbs={[{ label: say("journals.title"),
          href: hrefOf("ledger", "journals") }]} />
      <div className={ps.grid}>
        <Card as="section" labelledBy="periods-title" pad="md"
          container ariaLabel={say("p.period")}
          className={ps.wide}>
          <SectionHeader id="periods-title" title={say("p.period")} />
          <div className={ps.body}>
            <ul className={ps.list}>
              {LISTED_PERIODS.map((p) => (
                <Month key={p} period={p} api={api} say={say} />))}
            </ul>
          </div>
          {!api.canAct && (
            <div className={ps.foot}>
              <p className={s.note}>{say("p.readOnly")}</p>
            </div>)}
        </Card>
        <Card as="section" labelledBy="history-title" pad="md"
          informational ariaLabel={say("p.history")}
          className={ps.side}>
          <SectionHeader id="history-title" title={say("p.history")} />
          <div className={ps.body}>
            {done.length === 0 ? <Empty compact title={say("p.noHistory")} />
              : (
                <ul className={ps.list}>
                  {done.map((e) => {
                    const a = log.find((x) => x.kind === "period-ask" &&
                      x.seq === e.of);
                    return a === undefined || a.kind !== "period-ask"
                      ? null : (
                        <li key={e.seq} className={`${ps.row} ${ps.rowStack}`}>
                          <span className={s.itemMain}>
                            <span className={s.link}>
                              {monthName(a.period, lang)}:{" "}
                              {say(`status.${a.to}` as WordKey)}</span>
                            <span className={s.note}>{say("p.asked", {
                              name: api.d.employee(a.by).name.en,
                              reason: a.reason })}</span>
                          </span>
                          <StatusChip tone={e.verdict === "sign"
                            ? "positive" : "neutral"}>{e.verdict === "sign"
                            ? say("p.signed") : say("draft.declinedBy",
                              { note: e.note })} {formatDate(e.on, lang)}
                          </StatusChip>
                        </li>);
                  })}
                </ul>)}
          </div>
        </Card>
      </div>
      <PageFoot />
    </Page>
  );
}
