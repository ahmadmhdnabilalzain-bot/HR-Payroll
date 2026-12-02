import b from "../ui/button.module.css";
import { Avatar } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Pill } from "./pageParts";
import type { Meeting } from "./model";
import s from "./page.module.css";
import type { Page } from "./usePage";

/** The invitee table: reply, proposed time and note. Only the
 * organiser may move the meeting to a proposed time (HR may not). */
export function Attendees(p: { o: Page; m: Meeting }) {
  const { o, m } = p;
  const { say } = o;
  const toast = useToast();
  const work = o.mayWork(m) && m.cancelled === null;
  const when = (d: string, t: string): string =>
    say("page.time", { date: o.day(d), time: t });
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead>
          <tr>
            <th scope="col">{say("page.col.person")}</th>
            <th scope="col">{say("page.col.reply")}</th>
            <th scope="col">{say("page.col.time")}</th>
            <th scope="col">{say("page.col.note")}</th>
          </tr>
        </thead>
        <tbody>
          {m.invitees.map((i) => (
            <tr key={i.personId}>
              <td><span className={s.person}>
                <Avatar id={i.personId} name={o.name(i.personId)} size={32} />
                {o.name(i.personId)}{i.personId === o.me
                  ? ` ${say("core.you")}` : ""}</span></td>
              <td><Pill reply={i.reply} say={say} /></td>
              <td>{i.proposal === null ? "" : (
                <>
                  {when(i.proposal.date, i.proposal.time)}
                  {work && o.me === m.organiserId && (
                    <div>
                      <button type="button" className={`${b.btn} ${b.quiet}`}
                        onClick={() => {
                          const to = when(i.proposal?.date ?? "",
                            i.proposal?.time ?? "");
                          o.act({ type: "meeting-take-time", id: m.id,
                            personId: i.personId, by: o.me,
                            on: o.stamp() });
                          toast.show(say("page.moved", { when: to }));
                        }}>
                        {say("page.move", { when: when(i.proposal.date,
                          i.proposal.time) })}</button>
                    </div>)}
                </>)}</td>
              <td>{i.note}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}
