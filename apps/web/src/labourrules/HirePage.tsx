import { LABOUR_NOT_COMPUTED } from "@payroll/engine";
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

function Card(p: { r: HireRow }) {
  const o = useLr();
  const { say, today } = o;
  const { r } = p;
  const what = say(KIND[r.kind]);
  const lines = [sentence(o, r), say("exHire1"), say("exHire2")];
  return (
    <li className={s.card} data-reminder={r.kind}>
      <div className={s.cardHead}>
        <h2 className={s.name}>{r.name}</h2>
        <span className={s.tag}>{what}</span>
      </div>
      <p className={s.line}>{say("colDate")}: <strong>{o.day(r.date)}
      </strong>{" "}<span className={s.muted}>
        {r.date < today ? say("datePassed") : say("dateAhead")}</span></p>
      <p className={s.line}>{sentence(o, r)}</p>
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
    </li>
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
            {rows.map((r) => <Card key={r.ref} r={r} />)}
          </ul>)}
        <section className={s.block} aria-labelledby="lr-nc">
          <h2 id="lr-nc" className={s.name}>{say("ncTitle")}</h2>
          <p className={s.line}>{say("ncLede")}</p>
          <ul className={s.list} data-not-computed-list="">
            {HIRE_NOT_COMPUTED.map((k) => (
              <li key={k} className={s.card}>
                <NotComputed lead={labelOf(o, k)} why={reasonOf(o, k)} />
              </li>))}
          </ul>
        </section>
      </div>
    </Guard>
  );
}
