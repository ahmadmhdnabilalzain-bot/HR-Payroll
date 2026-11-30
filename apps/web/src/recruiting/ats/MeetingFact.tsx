import { screenHref } from "../nav";
import { useSay } from "./words";

/** The interview page's line for its video-meeting link: shown only
 * when a person typed one (seeded interviews have none). */
export function MeetingFact(p: { link: string }) {
  const say = useSay();
  if (p.link === "") return null;
  return (
    <>
      <dt>{say("slot.link")}</dt>
      <dd><a href={p.link} target="_blank" rel="noopener noreferrer"
        dir="ltr">{say("slot.openLink")}</a>{" "}
        <a href={screenHref("slots")}>{say("slot.change")}</a></dd>
    </>
  );
}
