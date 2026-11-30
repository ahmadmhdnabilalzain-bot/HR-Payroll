import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { canGive, canModerate } from "./access";
import { KudoCard } from "./KudoCard";
import { Page } from "./parts";
import { useEngage } from "./useEngage";
import { quietKudos } from "../ux/people/model";
import { visibleKudos } from "./wall";
import { KUDO_CATEGORIES, type KudoCategory } from "./types";
import s from "./engage.module.css";

/**
 * `#/engage/wall`: the recognition wall, newest first. Anyone can read
 * it and filter by category; anyone working can give recognition. A
 * hidden post is not shown, except to HR, who see why and can restore.
 */
export function Wall() {
  const { view, s: state, viewer, say } = useEngage();
  const [cat, setCat] = useState<KudoCategory | "all">("all");
  const all = quietKudos(state.uxPeople, view.today,
    visibleKudos(view.kudos, state, canModerate(viewer)));
  const rows = all.filter((k) => cat === "all" || k.category === cat);
  return (
    <Page id="eg-wall" title={say("wl.title")} lede={say("wl.lede")}
      actions={canGive(viewer) ? <a className={`${b.btn} ${b.primary}`}
        href={hrefOf("engage", "give")}>{say("wl.give")}</a> : undefined}>
      <div className={s.actions} role="group" aria-label={say("wl.filter")}>
        {(["all", ...KUDO_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" aria-pressed={cat === c}
            className={`${b.btn} ${cat === c ? b.primary : b.secondary}`}
            onClick={() => setCat(c)}>
            {c === "all" ? say("wl.all") : say(`cat.${c}`)}</button>))}
      </div>
      {rows.length === 0 ? <p className={s.muted}>{say("wl.none")}</p> : (
        <ul className={s.list} aria-label={say("wl.title")}>
          {rows.map((k) => <KudoCard key={k.id} k={k} />)}
        </ul>)}
      <p className={s.basis}>{say("wl.basis")}</p>
    </Page>
  );
}
