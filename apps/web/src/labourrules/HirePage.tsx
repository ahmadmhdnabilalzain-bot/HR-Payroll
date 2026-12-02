import { useState } from "react";
import { LABOUR_NOT_COMPUTED, isValidIsoDate } from "@payroll/engine";
import b from "../ui/button.module.css";
import h from "../people/hiring/hiring.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { BookControl, Guard, NotComputed, SubNav, Why } from "./Bits";
import { HIRE_NOT_COMPUTED, hireRows, type HireRow } from "./model";
import { useLr, type LrApi } from "./use";
import { keyOf, type Key } from "./words";
import s from "./labourrules.module.css";

const KIND: Record<HireRow["kind"], Key> = {
  "work-permit-application": "kindApply",
  "work-permit-renewal": "kindRenew",
  "transfer-permit-application": "kindTransfer" };
const TEXT: Record<HireRow["kind"], Key> = {
  "work-permit-application": "txApply",
  "work-permit-renewal": "txRenew",
  "transfer-permit-application": "txTransfer" };

const sentence = (o: LrApi, r: HireRow): string =>
  o.say(TEXT[r.kind], { days: r.days, end: o.day(r.end || r.date) });

const cap = (k: string): string => k.charAt(0).toUpperCase() + k.slice(1);

/** The reason of an unconfirmed key, in the page's language. */
export function reasonOf(o: LrApi, key: string): string {
  const k = keyOf("why", cap(key));
  return k === null ? LABOUR_NOT_COMPUTED[key] ?? "" : o.say(k);
}

export function labelOf(o: LrApi, key: string): string {
  const k = keyOf("nc", cap(key));
  return k === null ? key : o.say(k);
}

/** The entry date of a person: what it counts from, and the form. */
function Entry(p: { r: HireRow }) {
  const o = useLr();
  const { say, today } = o;
  const { r } = p;
  const [val, setVal] = useState(r.entrySource === "entered"
    ? r.entryOn : "");
  const [bad, setBad] = useState(false);
  return (
    <div className={s.entry} data-entry={r.entrySource}>
      <p className={s.line}>{r.entrySource === "joining"
        ? say("entryStandIn", { date: o.day(r.entryOn) })
        : say("entryEntered", { date: o.day(r.entryOn) })}</p>
      <label className={h.field}>
        <span>{say("entryLabel")}</span>
        <input type="date" value={val} disabled={!o.may}
          onChange={(e) => setVal(e.target.value)} />
      </label>
      {bad && <p className={s.line} role="alert">{say("entryBad")}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={!o.may} onClick={() => {
            if (!isValidIsoDate(val) || val > today) {
              setBad(true);
              return;
            }
            setBad(false);
            o.setEntry(r.personId, val);
          }}>{say("entrySave")}</button>
        {r.entrySource === "entered" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={!o.may} onClick={() => {
              setVal("");
              o.setEntry(r.personId, "");
            }}>{say("entryClear")}</button>)}
      </div>
    </div>
  );
}

function ReminderCard(p: { r: HireRow }) {
  const o = useLr();
  const { say, today } = o;
  const { r } = p;
  const what = say(KIND[r.kind]);
  const lines = [sentence(o, r), say("exHire1"), say("exHire2"),
    ...(r.kind === "work-permit-application" ? [r.entrySource ===
      "joining" ? say("entryStandIn", { date: o.day(r.entryOn) })
      : say("entryEntered", { date: o.day(r.entryOn) })] : [])];
  return (
    <Card as="li" pad="md">
      <div data-reminder={r.kind}>
        <SectionHeader title={r.name} sub={
          <StatusChip tone="neutral" quiet>{what}</StatusChip>} />
        <p className={s.line}>{say("colDate")}: <strong>{o.day(r.date)}
        </strong>{" "}<span className={s.muted}>
          {r.date < today ? say("datePassed") : say("dateAhead")}</span></p>
        <p className={s.line}>{sentence(o, r)}</p>
        {r.kind === "work-permit-application" && <Entry r={r} />}
        <p className={s.line}>{say("reminderLabel")}.{" "}
          {say("srcLabel")}: <a href={r.sourceUrl} target="_blank"
            rel="noreferrer">{say("openSource")}</a></p>
        <div className={s.actions}>
          <BookControl taskId={r.taskId} label={`${what}, ${r.name}`}
            onBook={() => o.book({ kind: "hire-book", ref: r.ref,
              title: say("taskHireTitle", { what, name: r.name }),
              note: say("taskHireNote", { date: o.day(r.date),
                what: sentence(o, r), source: r.sourceUrl }), due: r.date },
            "booked")} />
          <Why label={`${what}, ${r.name}`} title={say("exHireTitle")}
            lines={lines} trace={r.trace} />
        </div>
      </div>
    </Card>
  );
}

/** `#/labourrules/hire`: dated reminders for new hires and permits. */
export function HirePage() {
  const o = useLr();
  const { say, data, state } = o;
  const rows = hireRows(data, state);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("hireTitle")} lede={say("hireLede")} />
        <SubNav here="hire" />
        {rows.length === 0 ? <p className={s.line}>{say("hireNone")}</p> : (
          <ul className={s.list} aria-label={say("hireListLabel")}
            data-hire-list="">
            {rows.map((r) => <ReminderCard key={r.ref} r={r} />)}
          </ul>)}
        <Card as="section" informational labelledBy="lr-nc" pad="md">
          <SectionHeader id="lr-nc" title={say("ncTitle")} />
          <p className={s.line}>{say("ncLede")}</p>
          <ul className={s.list} data-not-computed-list="">
            {HIRE_NOT_COMPUTED.map((k) => (
              <Card as="li" key={k} variant="flat" informational pad="sm">
                <NotComputed lead={labelOf(o, k)} why={reasonOf(o, k)} />
              </Card>))}
          </ul>
        </Card>
      </div>
    </Guard>
  );
}
