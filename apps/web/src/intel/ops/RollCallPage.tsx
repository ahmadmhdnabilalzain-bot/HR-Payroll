import { useState } from "react";
import { DownloadPdf } from "../../pdf";
import b from "../../ui/button.module.css";
import { mayAct, mayStartRollCall } from "./access";
import { checkClash } from "./clash";
import { ALL_SITES, closureDoc, membersOf, nextEscalation, rollCalls,
  simulate, visibleMembers, waitingFor, type Member, type RollCall }
  from "./rollcall";
import { clashRulesOf } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, ClashNotes, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

/**
 * `#/intel/roll-call`: in an emergency, who is safe and who needs help.
 * Each person answers for themselves, in the app: there is no location
 * tracking. The live view is a list. Push, WhatsApp and SMS are seams
 * that are not connected here.
 */
export function RollCallPage() {
  const c = useOps();
  const all = rollCalls(c);
  const mine = waitingFor(c, c.viewer.me);
  return (
    <Page id="intel-rc" title="Roll-call"
      state={all.some((r) => !r.closed)
        ? { word: `${String(all.filter((r) => !r.closed).length)} open`,
          tone: "warning" } : { word: "None open" }}
      lede="Who is safe and who needs help, answered by each person for
        themselves. Nothing here tracks where anyone is.">
      {mine.map((r) => <Ask key={r.id} r={r} />)}
      {mayStartRollCall(c.viewer) && <Start />}
      <ul className={s.list} aria-label="Roll-calls">
        {all.map((r) => <Card key={r.id} r={r} />)}
        {all.length === 0 && (
          <li><Empty compact title="No roll-call has been started"
            why="Start one when everyone needs to say they are safe." />
          </li>)}
      </ul>
      <Basis>Each answer is the person's own. People with no answer are
        listed, not located. Push messages, WhatsApp and SMS are named seams
        and are not connected: today the prompt is in the app only. This
        page records answers; it does not tell anyone what to do in an
        emergency.</Basis>
    </Page>
  );
}

function Ask(p: { r: RollCall }) {
  const c = useOps();
  const act = useAct();
  const say = (answer: "safe" | "help"): void => act.log({
    kind: "rc-answer", rcId: p.r.id, employeeId: c.viewer.me, answer },
  answer === "safe" ? "Thank you: marked safe." : "Marked as needing help. " +
    "Your manager and HR can see it.");
  return (
    <section className={s.warn} role="alert" aria-label="Roll-call for you">
      <p><strong>Roll-call: {p.r.siteName}.</strong> Are you safe?</p>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => say("safe")}>I am safe</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => say("help")}>I need help</button>
      </div>
    </section>
  );
}

function Start() {
  const c = useOps();
  const act = useAct();
  const [site, setSite] = useState(ALL_SITES);
  const [drill, setDrill] = useState("");
  const warn = drill === "" ? [] : checkClash({ date: drill, kind: "drill" },
    clashRulesOf(c));
  const n = membersOf(c, site).length;
  return (
    <section className={s.section} aria-labelledby="rc-start">
      <h2 className={s.h2} id="rc-start">Start a roll-call</h2>
      <div className={s.row}>
        <label className={s.field}><span>Who</span>
          <select className={s.input} value={site}
            onChange={(e) => setSite(e.target.value)}>
            <option value={ALL_SITES}>Everyone</option>
            {c.d.intelOps.sites.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>))}
          </select></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!mayAct(c.viewer) || n === 0}
          onClick={() => act.log({ kind: "rc-start", rcId:
            act.nextId("rc"), siteId: site, members: membersOf(c, site) },
          `Roll-call started for ${String(n)} people.`)}>
          Start for {n} people</button>
      </div>
      <div className={s.row}>
        <label className={s.field}><span>Check a drill date first</span>
          <input type="date" className={s.input} value={drill}
            onChange={(e) => setDrill(e.target.value)} /></label>
      </div>
      <ClashNotes warnings={warn} name={c.name} />
    </section>
  );
}

function Group(p: { title: string; rows: readonly Member[]; id: string }) {
  const c = useOps();
  return (
    <section className={s.group} aria-labelledby={p.id}>
      <h3 className={s.groupTitle} id={p.id}>{p.title} ({p.rows.length})</h3>
      <ul className={s.names}>
        {p.rows.map((m) => (
          <li key={m.employeeId}><Pill>{c.name(m.employeeId)}
            {m.escalated.length > 0 ? `, told ${m.escalated.map(
              c.name).join(" then ")}` : ""}</Pill></li>))}
        {p.rows.length === 0 && <li className={s.muted}>No one.</li>}
      </ul>
    </section>
  );
}

function Card(p: { r: RollCall }) {
  const c = useOps();
  const act = useAct();
  const r = p.r;
  const can = mayStartRollCall(c.viewer);
  const see = (xs: readonly Member[]): Member[] => visibleMembers(c, r, xs);
  const pending = r.notYet.filter((m) => nextEscalation(c, m) !== null);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{r.siteName}</h2>
        <span className={s.meta}>{`Started ${r.startedOn} by ` +
          `${c.name(r.startedBy)}. ${r.closed ? "Closed." : "Open."}`}</span>
      </div>
      {can && (
        <Strip items={[["In the group", r.members.length], ["Safe",
          r.safe.length], ["Need help", r.needHelp.length],
        ["No answer yet", r.notYet.length]]} />)}
      <Group id={`${r.id}-help`} title="Need help"
        rows={see(r.needHelp)} />
      <Group id={`${r.id}-no`} title="No answer yet"
        rows={see(r.notYet)} />
      <Group id={`${r.id}-safe`} title="Safe" rows={see(r.safe)} />
      {can && (
        <div className={s.actions}>
          {!r.closed && (
            <>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={pending.length === 0}
                onClick={() => act.logMany(pending.map((m) => ({ e: {
                  kind: "rc-escalate" as const, rcId: r.id,
                  employeeId: m.employeeId,
                  toId: nextEscalation(c, m)! } })),
                `Escalated ${String(pending.length)} missing answers.`)}>
                Escalate {pending.length} with no answer</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={r.notYet.length === 0}
                onClick={() => act.logMany(simulate(r, 5).map((x) => ({
                  e: { kind: "rc-answer" as const, rcId: r.id,
                    employeeId: x.employeeId, answer: x.answer },
                  by: x.employeeId })), "Test answers added for up to " +
                  "five people.")}>Test: simulate 5 answers</button>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => act.log({ kind: "rc-close", rcId: r.id },
                  "Roll-call closed.")}>Close roll-call</button>
            </>)}
          {r.closed && (
            <DownloadPdf doc={() => closureDoc(c, r)}
              filename={`roll-call-${r.id}`} />)}
        </div>)}
    </li>
  );
}
