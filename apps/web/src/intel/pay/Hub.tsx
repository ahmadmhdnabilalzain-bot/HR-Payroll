import { PageHead } from "../../ui/templates";
import { canOpen, type IpPage } from "./access";
import { Basis, ipHref, NotAvailable, PAGE_TITLE } from "./parts";
import { useIp } from "./store";
import s from "./ip.module.css";

const JOBS: readonly [Exclude<IpPage, "finding">, string][] = [
  ["liability", "What the company would owe for end of service and unused " +
    "leave today, by the day and for the next year."],
  ["wps", "Problems in the salary file before it goes to the bank, with a " +
    "proposed fix for each and a re-check."],
  ["holdback", "Commission held until the client pays, released on " +
    "sign-off."],
  ["recurring", "Recurring charges still paid for people who left, " +
    "duplicates and price jumps."],
  ["slider", "Trade cash for leave, allowances or benefits with the cost " +
    "to the company held constant, consequences first."],
  ["lattice", "The next two grades, the skills they ask for and a " +
    "labelled estimate of the gratuity."],
  ["dependants", "Family visas, Emirates IDs, school allowance and air " +
    "tickets, with renewals started early."],
  ["travel", "Per-diem and attendance for signed-off business trips."],
  ["settings", "The settings this module adds, with their limits."],
];

/** `#/intel-pay`: the pages this person may open. */
export function Hub() {
  const { viewer } = useIp();
  const mine = JOBS.filter(([p]) => canOpen(viewer, p));
  if (mine.length === 0) return <NotAvailable />;
  return (
    <section className={s.page} aria-labelledby="ip-hub">
      <PageHead id="ip-hub" title="Pay intelligence"
        lede="Figures from the engine, proposals that need a person's
          sign-off, nothing that moves money." />
      <ul className={s.cards}>
        {mine.map(([p, text]) => (
          <li key={p} className={s.card}>
            <h2 className={s.cardTitle}><a href={ipHref(p)}>
              {PAGE_TITLE[p]}</a></h2>
            <p className={s.muted}>{text}</p>
          </li>))}
      </ul>
      <Basis>Estimates and proposals only. The company decides its own
        legal settings.</Basis>
    </section>
  );
}
