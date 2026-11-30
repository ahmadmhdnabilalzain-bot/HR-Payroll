import { screenHref } from "../nav";
import { useSay } from "./words";

/** The applicant tracking screens on the Recruiting hub's list: the CV
 * reader for HR and the General Manager, the ranking and the interview
 * slots for everyone who reaches the hub. */
export function AtsLinks(p: { office: boolean }) {
  const say = useSay();
  return (
    <>
      {p.office && <li><a href={screenHref("cv")}>{say("hub.cv")}</a></li>}
      <li><a href={screenHref("ranking")}>{say("hub.ranking")}</a></li>
      <li><a href={screenHref("slots")}>{say("hub.slots")}</a></li>
    </>
  );
}
