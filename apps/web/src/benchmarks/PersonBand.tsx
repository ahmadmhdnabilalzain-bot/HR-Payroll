import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { amountsHidden } from "../ui/mask";
import { placeOf } from "./compa";
import { href, Fig } from "./parts";
import { Working } from "./People";
import { useBenchmarks } from "./useBenchmarks";
import s from "./benchmarks.module.css";

/**
 * A person's place in the client's own survey band, on their pay view.
 * Shown to HR and the General manager only, and only while a survey is
 * imported and has a band for this person: otherwise nothing at all (no
 * heading, no empty box), so the default story is unchanged.
 */
export function PersonBand(p: { id: string }) {
  const o = useBenchmarks();
  const person = o.seed.people.find((x) => x.id === p.id);
  if (!o.sees || o.bands.length === 0 || person === undefined) return null;
  const pl = placeOf(person, o.bands);
  if (pl === null) return null;
  return (
    <Card as="section" labelledBy="bm-pos-h" container className={s.block}>
      <SectionHeader level={2} id="bm-pos-h" title={o.say("pos.title")} />
      <p>{o.say("col.compa")}: <Working o={o} person={person} place={pl}
        kind="compa" />{" · "}{o.say("col.position")}: <Working o={o}
        person={person} place={pl} kind="position" />
      {amountsHidden(o.state) ? null : <> {"·"} {o.say(
        `where.${pl.where}`)}</>}</p>
      <p className={s.muted}>{o.say("col.band")}: <Money value={pl.band.min}
        size="sm" />{" – "}<Money value={pl.band.max} size="sm" />
        {" · "}{o.say("pos.source", { source: pl.band.source })}</p>
      <a href={href("people")}>{o.say("pos.all")}</a>
    </Card>
  );
}
