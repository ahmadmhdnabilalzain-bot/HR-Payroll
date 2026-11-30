import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useWords } from "./words";

/** "Schedule this one-to-one": opens the meeting form with the person
 * already invited. */
export function ScheduleOneOne(p: { personId: string }) {
  const w = useWords();
  return (
    <a className={`${b.btn} ${b.secondary}`} data-schedule-oneone
      href={hrefOf("meetings", "new", "with", p.personId)}>
      {w("today.oneOne")}</a>
  );
}
