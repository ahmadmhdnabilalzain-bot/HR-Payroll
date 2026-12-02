import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { Card } from "../ui/kit";
import { Empty } from "../ui/templates";
import { useEngage } from "./useEngage";
import { quietKudos } from "../ux/people/model";
import { receivedBy, visibleKudos } from "./wall";
import s from "./engage.module.css";

const SHOWN = 5;

/**
 * The profile's Recognition section: the latest posts that thanked this
 * person, newest first, with a link to the whole wall. Hidden posts are
 * left out (HR sees them on the wall, where they can restore them).
 */
export function RecognitionSection(p: { personId: string }) {
  const { view, s: state, say, lang, nameOf } = useEngage();
  const mine = receivedBy(quietKudos(state.uxPeople, view.today,
    visibleKudos(view.kudos, state, false)), p.personId);
  return (
    <section className={s.section} aria-labelledby="eg-prof"
      data-profile-recognition="">
      <h2 id="eg-prof" className={s.h2}>{say("pf.title")}</h2>
      {mine.length === 0 ? <Empty compact title={say("pf.none")} /> : (
        <ul className={s.list} aria-label={say("pf.title")}>
          {mine.slice(0, SHOWN).map((k) => (
            <Card as="li" key={k.id} pad="md" informational className={s.kudo}>
              <p className={s.kudoMsg}>{k.message}</p>
              <p className={s.meta}>{say("pf.from", { name: nameOf(k.from),
                cat: say(`cat.${k.category}`),
                date: formatDate(k.on, lang) })}</p>
            </Card>))}
        </ul>)}
      <p><a href={hrefOf("engage", "wall")}>{say("pf.wall")}</a></p>
    </section>
  );
}
