import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, Block, Method, Note, Page, Status, Tabs } from "./Bits";
import { JournalTable } from "./JournalTable";
import { maySign, mayWork } from "./access";
import { runSumWhy } from "./explain";
import { catName, CAT_IDS } from "./model";
import { buildRun, runJournal } from "./run";
import { runWhy } from "./rules";
import type { Assets } from "./useAssets";
import { assetOf, firstUnposted, runFor, runMonths, runOf }
  from "./world";
import { Empty } from "../ui/templates";
import { Card } from "../ui/kit";
import s from "./assets.module.css";

/** `#/assets/run`: the months to run, and every run so far. */
export function RunList(p: { a: Assets }) {
  const { a } = p;
  const { say, w, state } = a;
  const toast = useToast();
  const months = runMonths(a.today);
  const next = firstUnposted(w);
  const prep = (month: string): void => {
    a.act({ type: "fa-run-prepare", month, by: a.me, on: a.today });
    toast.show(say("run.prepared"));
    navigate("assets", "run", `run-${state.assets.next.run}`);
  };
  return (
    <Page title={say("run.title")}>
      <Tabs at="run" say={say} />
      <p className={s.muted}>{say("run.intro")}</p>
      <Method say={say} />
      <ul className={s.rows}>
        {months.map((m) => {
          const r = runFor(w, m);
          const plan = buildRun(w.assets, m);
          const why = r !== undefined ? null : runWhy(state, m, a.today);
          const label = a.month(m);
          return (
            <Card as="li" key={m} container pad="md" className={s.row}>
              <div className={s.rowMain}>
                <strong>{label}</strong>{" "}
                {r === undefined && <span className={s.muted}>
                  {say("run.assetsN", { n: plan.lines.length })}{" "}
                  <Explainable explanation={runSumWhy(say, m, plan.lines
                    .map((l) => ({ tag: assetOf(w, l.assetId)?.tag ?? "",
                      n: l.amount })), plan.total)}>
                    <Amt n={plan.total} /></Explainable></span>}
                {r !== undefined && <a href={hrefOf("assets", "run", r.id)}>
                  {say("run.open")}</a>}
                {why !== null && m === next && <span className={s.muted}>
                  {a.why(why)}</span>}
                {r === undefined && m !== next && <span className={s.muted}>
                  {say("run.orderNote")}</span>}
              </div>
              <div className={s.rowSide}>
                <Status state={r === undefined ? "open" : r.state}
                  word={say(r === undefined ? "rs.open"
                    : `rs.${r.state}`)} />
                {r === undefined && mayWork(a.seat) && m === next && (
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled={why !== null} onClick={() => prep(m)}>
                    {say("run.run", { month: label })}</button>)}
              </div>
            </Card>);
        })}
      </ul>
      <Block title={say("run.all")} container>
      {w.runs.length === 0 && (
        <div className={s.flatEmpty}>
          <Empty compact title={say("run.none")} />
        </div>)}
      <ul className={s.rows}>
        {w.runs.map((r) => (
          <Card as="li" key={r.id} container pad="md" className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("assets", "run", r.id)}>
                <strong>{a.month(r.month)}</strong></a>
              <span className={s.muted}>{say("run.by", { who: a.who(r.by),
                day: a.day(r.on) })}</span></div>
            <div className={s.rowSide}>
              <Status state={r.state} word={say(`rs.${r.state}`)} />
              <Amt n={r.total} /></div>
          </Card>))}
      </ul>
      </Block>
    </Page>
  );
}

/** `#/assets/run/<id>`: one run, its lines, journal and sign-off. */
export function RunPage(p: { a: Assets; id: string }) {
  const { a } = p;
  const { say, w, state } = a;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const r = runOf(w, p.id);
  if (r === undefined) {
    return <Page title={say("run.title")}><Tabs at="run" say={say} />
      <p className={s.muted}>{say("run.gone")}</p></Page>;
  }
  const jid = `auto:assets:run:${r.month}`;
  const reversed = state.ledgerLog.some((e) => e.kind === "reverse" &&
    e.of === jid);
  const sign = maySign(a.seat) && r.by !== a.me && r.state === "waiting";
  const decide = (verdict: "sign-off" | "decline"): void => {
    a.act({ type: "fa-run-decide", id: r.id, verdict, by: a.me,
      on: a.today, reason });
    toast.show(say(verdict === "sign-off" ? "run.posted" : "run.declined"));
  };
  return (
    <Page title={say("run.heading", { month: a.month(r.month) })}>
      <Tabs at="run" say={say} />
      <p className={s.muted}><a href={hrefOf("assets", "run")}>
        {say("run.back")}</a></p>
      <div className={s.actions}>
        <Status state={r.state} word={say(`rs.${r.state}`)} /></div>
      <Card container pad="md">
      <ul className={s.where}>
        <li><strong>{say("run.preparedBy")}</strong>{a.who(r.by)}, {a.day(
          r.on)}</li>
        <li><strong>{say("run.journalDate")}</strong>{a.day(r.date)}</li>
        {r.decidedBy !== null && <li><strong>{say("run.decidedBy")}
        </strong>{a.who(r.decidedBy)}, {a.day(r.decidedOn)}</li>}
        {r.reason !== "" && <li><strong>{say("run.reason")}</strong>
          {r.reason}</li>}
        <li><strong>{say("run.total")}</strong>
          <Explainable explanation={runSumWhy(say, r.month, r.lines.map(
            (l) => ({ tag: assetOf(w, l.assetId)?.tag ?? "",
              n: l.amount })), r.total)}><Amt n={r.total} /></Explainable>
        </li>
      </ul>
      </Card>
      <Card container pad="md">
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("run.asset")}</th>
            <th>{say("form.category")}</th>
            <th className={s.num}>{say("sch.charge")}</th></tr></thead>
          <tbody>
            {r.lines.map((l) => {
              const x = assetOf(w, l.assetId);
              return (
                <tr key={l.assetId}>
                  <td><a href={hrefOf("assets", l.assetId)}>
                    {x?.tag} {x?.description}</a></td>
                  <td>{catName(l.category, a.lang)}</td>
                  <td className={s.num}><Amt n={l.amount} /></td></tr>);
            })}
          </tbody>
          <tfoot>
            {CAT_IDS.map((c) => {
              const n = r.lines.filter((l) => l.category === c)
                .reduce((t, l) => t + l.amount, 0);
              return n === 0 ? null : (
                <tr key={c}><th colSpan={2}>{catName(c, a.lang)}</th>
                  <td className={s.num}><Amt n={n} /></td></tr>);
            })}
          </tfoot>
        </table>
      </div>
      </Card>
      <JournalTable a={a} id={jid} title={say("run.journal")}
        lines={runJournal(r.lines)} />
      {r.state === "waiting" && (
        <Card container pad="md"><div className={s.form}>
          <p className={s.noteText}>{say("run.waitingNote", {
            who: a.who(r.by) })}</p>
          {sign && <label className={s.field}>{say("run.declineWhy")}
            <input value={reason}
              onChange={(e) => setReason(e.target.value)} /></label>}
          <div className={s.actions}>
            {sign && <>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => decide("sign-off")}>{say("act.signOff")}
              </button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={reason.trim().length < 3}
                onClick={() => decide("decline")}>{say("act.decline")}
              </button></>}
            {r.by === a.me && <>
              <span className={s.muted}>{say("run.notYours")}</span>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => a.act({ type: "fa-run-withdraw", id: r.id,
                  by: a.me })}>{say("act.takeBack")}</button></>}
          </div>
        </div></Card>)}
      {r.state === "posted" && <Note>
        {say(reversed ? "run.reversed" : "run.postedNote")}</Note>}
    </Page>
  );
}
