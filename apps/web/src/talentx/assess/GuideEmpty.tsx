import { hrefOf } from "../../demo/route";
import { Guide } from "../../ui/templates";
import { useSay } from "./words";

/** The headed page for a list with nothing in it yet (interviews or
 * results): why, what fills it, and the way on to recruiting. */
export function GuideEmpty(p: { a: "int" | "res" }) {
  const say = useSay();
  return (
    <Guide title={say(`${p.a}.guideTitle`)} why={say(`${p.a}.guideWhy`)}
      steps={[say("guide.s1"), say("guide.s2"), say("guide.s3")]}
      way={{ label: say("guide.way"),
        href: hrefOf("people", "recruiting") }} />
  );
}
