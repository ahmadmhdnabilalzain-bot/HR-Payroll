import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { personFor } from "../../demo/time-off";
import { addDaysIso, useDesk } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { queueDoc, runSheetDoc } from "./doc";
import { ACTION_WORD, IDEA, jobsOf, readyToSend, stepEntry, stepWord,
  type Job } from "./model";
import { PAPER_STEPS } from "../data";

/**
 * `#/desk/courier`: letters that need a wet-ink original, from signed
 * to delivered. Each step is ticked by a person in order (printed,
 * signed in ink, stamped, sent, delivered). The run sheet lists what a
 * courier or the office carries; "Mark all as sent" moves them on in
 * one step. The letter's contents never appear here.
 */
export function Courier(p: { rest: string[] }) {
  const c = useDesk();
  const { state } = useDemo();
  const act = useDo();
  const jobs = jobsOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? jobs : jobs.filter((j) => j.id === id);
  const ready = readyToSend(jobs);
  const day = (iso: string): string => formatDate(iso, "en");
  const sendAll = (): void => act.logMany(ready.map((j) => ({ idea: IDEA,
    kind: "paper-step", ref: j.id, data: { step: "sent" } })),
  `${String(ready.length)} ${ready.length === 1 ? "item" : "items"} ` +
    "marked sent.");
  const bookRun = (): void => {
    act.book({ title: `Courier run: ${String(ready.length)} ` +
      `${ready.length === 1 ? "original" : "originals"}`,
    assigneeId: personFor(c.d, "hr"), dueDate: addDaysIso(c.asOf, 1),
    note: ready.map((j) => `${j.title} to ${j.destination}`).join("; ") },
    { idea: IDEA, kind: "run-book", ref: "run" },
    "Courier run booked as a task.");
  };
  const late = jobs.filter((j) => j.state === "late").length;
  return (
    <Page id="courier" title="Paper letters"
      state={late > 0 ? { word: `${String(late)} late`, tone: "danger" }
        : ready.length > 0 ? { word: `${String(ready.length)} ready` }
          : { word: "Up to date", tone: "success" }}
      lede="Letters that go out as signed originals: from ready to
        delivered, one step at a time, with a run sheet for whoever
        carries them."
      {...(id === undefined ? {} : { back: { label: "Paper letters",
        href: hrefOf("desk", "courier") } })}
      actions={<DownloadDoc filename="paper-letters"
        doc={() => queueDoc(c, jobs)} />}>
      <Strip items={[["In the queue", jobs.filter((j) =>
        j.state !== "delivered").length],
      ["Late", jobs.filter((j) => j.state === "late").length],
      ["Ready for a courier", ready.length]]} />
      {id === undefined && ready.length > 0 && (
        <section className={s.card} aria-label="Ready for a courier">
          <h2 className={s.cardTitle}>Ready for a courier</h2>
          <p className={s.meta}>{String(ready.length)}{" "}
            {ready.length === 1 ? "original is" : "originals are"} printed,
            signed and stamped.</p>
          <div className={s.actions}>
            {!c.viewer.readOnly && (
              <>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={sendAll}>Mark all as sent</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={bookRun}>Book the courier run</button>
              </>)}
            <DownloadDoc filename="paper-run-sheet"
              doc={() => runSheetDoc(c, ready)} />
          </div>
        </section>)}
      {shown.length === 0 ? <p className={s.muted}>Nothing to send.</p> : (
        <ul className={s.list} aria-label="Paper letters">
          {shown.map((j) => <Card key={j.id} j={j} day={day} />)}
        </ul>)}
      <Basis>Read from: signed letters of the kinds the company sends
        on paper, and its own list of other originals. The step marks are
        what people recorded; nothing is sent or posted by this page.</Basis>
    </Page>
  );
}

function Card(p: { j: Job; day(iso: string): string }) {
  const { j } = p;
  const c = useDesk();
  const act = useDo();
  const entry = stepEntry(j);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("courier", j.id))}>
            {j.title}</a></h2>
        <Pill strong={j.state === "late"}>{j.state === "delivered"
          ? "Delivered" : j.state === "late" ? "Late" : "In the queue"}
        </Pill>
      </div>
      <p className={s.meta}>For {c.name(j.employeeId)}. Goes to{" "}
        {j.destination}; signed in ink by {j.signer}; due {p.day(j.dueOn)};{" "}
        {j.by === "hand" ? "by hand" : "by courier"}.</p>
      <ol className={s.names} aria-label="Steps">
        {PAPER_STEPS.map((x) => {
          const hit = j.done.find((d) => d.step === x.id);
          return (
            <li key={x.id}>
              <Pill strong={hit !== undefined}>
                {hit === undefined ? x.word : `${x.word} ${p.day(hit.on)}`}
              </Pill>
            </li>);
        })}
      </ol>
      {entry !== null && !c.viewer.readOnly && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log(entry, `${stepWord(entry.data.step)}.`)}>
            {ACTION_WORD[entry.data.step]}</button>
        </div>)}
    </li>
  );
}
