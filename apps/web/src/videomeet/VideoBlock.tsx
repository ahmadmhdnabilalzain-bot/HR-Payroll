import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import type { IntView } from "../recruiting/log";
import { useRec } from "../recruiting/useRec";
import { linkRights } from "./access";
import { connectorLink, isConnectorLink } from "./connector";
import { remindersOf, type ReminderRow } from "./log";
import type { ReminderState } from "./reminders";
import s from "./videomeet.module.css";
import { useVideo } from "./useVideo";
import { say, type VKey } from "./words";

const STATE: Record<ReminderState, VKey> = { scheduled: "stScheduled",
  due: "stDue", sent: "stSent" };

/**
 * The video link of one interview, for the people who may see it: the
 * connector's button (HR books and edits), where the link came from, and
 * the two reminders. Nothing is shown while the feature is off.
 */
export function VideoBlock(p: { iv: IntView }) {
  const v = useVideo();
  const rec = useRec();
  const { lang } = useLocale();
  if (!v.on) return null;
  const rights = linkRights(v.data, v.state, p.iv);
  if (!rights.see) return null;
  const tx = (k: VKey, vars?: Record<string, string>): string =>
    say(k, lang, vars);
  const rem = remindersOf(v.data, v.state, p.iv);
  const id = p.iv.id;
  const booked = p.iv.status === "booked";
  const create = (): void => {
    v.send({ kind: "connector", interviewId: id });
    rec.run({ kind: "interview-link", interviewId: id,
      link: connectorLink(id), before: p.iv.meetingLink }, tx("linkMade"));
  };
  const when = (r: ReminderRow): string => tx("line", {
    when: tx(r.key), date: formatDate(r.at.iso, lang), time: r.at.time,
    state: tx(STATE[r.state]) });
  return (
    <Card as="div" labelledBy={`vm-${id}`} variant="flat" container>
      <SectionHeader level={3} id={`vm-${id}`} title={tx("head")} />
      {isConnectorLink(p.iv.meetingLink) && (
        <p className={s.quiet}>{tx("madeBy")}</p>
      )}
      {rights.edit && booked && (
        <div className={s.row}>
          <Button variant="secondary" onClick={create}>{tx("create")}
          </Button>
        </div>
      )}
      {booked && p.iv.meetingLink !== "" && (
        <Card as="div" variant="flat" pad="sm" container>
          <SectionHeader level={3} title={tx("remHead")} />
          {rem.scheduled ? (
            <>
              <p className={s.quiet}>{tx("remNote")}</p>
              <ul className={s.chain}>
                {rem.rows.map((r) => (
                  <li key={r.key}>
                    <span>{when(r)}</span>
                    {rights.edit && r.state === "due" && (
                      <Button variant="quiet" onClick={() => v.run({
                        kind: "remind-sent", interviewId: id, key: r.key },
                      tx("sentDone"))}>{tx("sent")}</Button>
                    )}
                  </li>
                ))}
              </ul>
              {rights.edit && rem.undoSeq !== null && (
                <div className={s.row}>
                  <Button variant="secondary" onClick={() => v.undo(
                    rem.undoSeq!, tx("unscheduled"))}>{tx("unschedule")}
                  </Button>
                </div>
              )}
            </>
          ) : rights.edit && (
            <div className={s.row}>
              <Button variant="secondary" onClick={() => v.run({
                kind: "remind-set", interviewId: id }, tx("scheduled"))}>
                {tx("schedule")}</Button>
            </div>
          )}
        </Card>
      )}
    </Card>
  );
}
