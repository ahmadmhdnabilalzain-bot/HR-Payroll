import { hrefOf } from "../demo/route";
import p from "../people/page.module.css";
import s from "../people/Profile.module.css";
import { gccName } from "./data";
import { useEmirati } from "./useEmirati";
import type { WordKey } from "./words";

const TRI: Record<string, WordKey> = { yes: "tri.yes", no: "tri.no",
  unknown: "tri.unknown" };
const GROUP: Record<string, WordKey> = { emirati: "g.emirati",
  gcc: "g.gcc", other: "g.other" };

/**
 * The person's Emirati record on their profile: the nationality group,
 * the skilled post, the permit, wage protection and pension states and
 * the Nafis status. HR and the General manager only; the full record
 * and its changes are on the Emirati records page.
 */
export function EmiratiProfile(q: { personId: string }) {
  const e = useEmirati();
  if (!e.office || !e.state.intel.flags["intel.emiratisation"]) return null;
  const r = e.recs.find((x) => x.id === q.personId);
  if (r === undefined) return null;
  const waiting = e.em.pending.filter((x) => x.status === "open" &&
    x.personId === r.id).length;
  const line = (label: WordKey, value: string) => (
    <li key={label} className={s.line}>
      <span>{e.say(label)}</span><span>{value}</span></li>);
  return (
    <section className={p.section} aria-labelledby="emi-title"
      data-emirati-profile="">
      <header className={s.head}>
        <h2 id="emi-title" className={s.title}>{e.say("pf.title")}</h2>
        <a className={s.link} href={hrefOf("intel", "emirati-records")}>
          {e.say("pf.open")}</a>
      </header>
      <ul className={s.group}>
        {line("c.group", `${e.say(GROUP[r.group] ?? "g.other")}${
          r.gccCountry === null ? "" : `, ${gccName(r.gccCountry, e.lang)}`
        }`)}
        {line("c.skilled", e.say(r.skilled === null ? "sk.unknown"
          : r.skilled ? "sk.yes" : "sk.no"))}
        {line("c.permit", e.say(TRI[r.permit] ?? "tri.unknown"))}
        {line("c.wps", e.say(TRI[r.wps] ?? "tri.unknown"))}
        {line("c.pension", e.say(TRI[r.pension] ?? "tri.unknown"))}
        {r.group === "emirati" && line("c.nafis",
          e.say(TRI[r.nafis.enrolled] ?? "tri.unknown"))}
      </ul>
      {waiting > 0 && <p className={s.foot}>{e.say("pf.pending",
        { n: waiting })}</p>}
    </section>
  );
}
