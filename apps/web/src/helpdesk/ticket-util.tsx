import { deskHref, Page } from "./bits";
import type { Ticket } from "./model";
import type { Desk } from "./useDesk";
import s from "./helpdesk.module.css";
import x from "./tickets.module.css";

/** Every person of the demo roster, for the pickers. */
export const peopleOf = (desk: Desk) => desk.data.people.people();

/** Whole days and hours since a minute, in the page's language. */
export function ageText(desk: Desk, from: number): string {
  const m = Math.max(0, desk.now - from);
  if (m >= 1440) return desk.say("tk.age.days", { n: Math.floor(m / 1440) });
  const h = Math.floor(m / 60);
  return h === 0 ? desk.say("core.mins", { n: m })
    : desk.say("core.hours", { n: h });
}

/** Who asked: the typed name, or the colleague for a staff request. */
export const requesterOf = (desk: Desk, t: Ticket): string =>
  t.kind === "staff" && t.employeeId !== null
    ? desk.who(t.employeeId) : t.requesterName;

/** A page that is never blank: not found, or not for this seat. */
export function Gone(p: { desk: Desk; back: string[] }) {
  return (
    <Page title={p.desk.say("tk.gone.title")}>
      <p className={s.muted}>{p.desk.say("tk.gone.body")}</p>
      <a className={x.tap} href={deskHref(...p.back)}>
        {p.desk.say("tk.gone.back")}</a>
    </Page>
  );
}
