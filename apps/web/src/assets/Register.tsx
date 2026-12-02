import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, StatTile } from "../ui/kit";
import { Landmark, ListChecks, TrendingDown, Wallet } from "../ui/kit/icons";
import { Amt, Method, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import { sumWhy } from "./explain";
import { CAT_IDS, catName } from "./model";
import { totalsOf } from "./totals";
import type { Assets } from "./useAssets";
import { nbvOf, standingOf, type Standing } from "./world";
import s from "./assets.module.css";

const FILTERS: ("all" | Standing)[] = ["all", "inuse", "full", "disposed"];

/** `#/assets/register`: every asset, and the register's totals. */
export function Register(p: { a: Assets }) {
  const { a } = p;
  const { say, w } = a;
  const [filter, setFilter] = useState<"all" | Standing>("all");
  const tot = totalsOf(w);
  const t = tot.all;
  const rows = w.assets.filter((x) => filter === "all" ||
    standingOf(w, x) === filter);
  const why = (key: "cost" | "acc" | "nbv", title: string) =>
    sumWhy(say, `fa:total:${key}`, title, CAT_IDS.map((id) => ({
      label: catName(id, a.lang), n: tot.cats[id][key] })), t[key]);
  const tiles: [string, number, "cost" | "acc" | "nbv"][] = [
    [say("reg.cost"), t.cost, "cost"], [say("reg.acc"), t.acc, "acc"],
    [say("reg.nbv"), t.nbv, "nbv"]];
  const icons = { cost: Wallet, acc: TrendingDown, nbv: Landmark };
  return (
    <Page title={say("reg.title")}>
      <Tabs at="register" say={say} />
      <p className={s.muted}>{say("reg.intro")}</p>
      <Method say={say} />
      <div className={s.tiles}>
        {tiles.map(([label, n, key]) => (
          <StatTile key={key} flat label={label} icon={icons[key]}
            value={<Explainable explanation={why(key, label)}>
              <Amt n={n} size="md" /></Explainable>} />))}
        <StatTile label={say("reg.count")} icon={ListChecks}
          href={hrefOf("assets", "report")} value={t.count} />
      </div>
      {mayWork(a.seat) && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("assets", "new")}>{say("reg.add")}</a></div>}
      <div className={b.seg} role="group"
        aria-label={say("reg.filter")}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={b.segItem}
            onClick={() => setFilter(f)}>{say(`sf.${f}`)}</button>))}
      </div>
      {rows.length === 0 && <p className={s.muted}>{say("reg.none")}</p>}
      <ul className={s.rows}>
        {rows.map((x) => {
          const st = standingOf(w, x);
          return (
            <Card as="li" key={x.id} container className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("assets", x.id)}><strong>{x.tag}</strong>
                  {" "}{x.description}</a>
                <span className={s.muted}>{catName(x.category, a.lang)}
                  {", "}{say("reg.acquired", { day: a.day(x.acquired) })}
                  {x.seeded ? `, ${say("reg.broughtForward")}` : ""}</span>
                <span className={s.muted}>{x.location}</span>
              </div>
              <div className={s.rowSide}>
                <Status state={st} word={say(`sf.${st}`)} />
                <Amt n={x.cost} />
                {st !== "disposed" && <span className={s.muted}>
                  {say("reg.nbvShort")} <Amt n={nbvOf(w, x)} /></span>}
              </div>
            </Card>);
        })}
      </ul>
    </Page>
  );
}
