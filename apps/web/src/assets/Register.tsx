import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { DataTable } from "../ui/DataTable";
import { LinkItem } from "../ui/RowLink";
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
  return (
    <Page title={say("reg.title")}>
      <Tabs at="register" say={say} />
      <p className={s.muted}>{say("reg.intro")}</p>
      <Method say={say} />
      <ul className={s.tiles}>
        {tiles.map(([label, n, key]) => (
          <li key={key} className={s.tile}>
            <span>{label}</span>
            <span className={s.tileNum}>
              <Explainable explanation={why(key, label)}>
                <Amt n={n} size="md" /></Explainable></span>
          </li>))}
        <LinkItem className={s.tile} href={hrefOf("assets", "report")}>
          <span>{say("reg.count")}</span>
          <span className={s.tileNum}>{t.count}</span></LinkItem>
      </ul>
      {mayWork(a.seat) && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("assets", "new")}>{say("reg.add")}</a></div>}
      <div className={`${b.seg} ${s["fit"] ?? ""}`} role="group"
        aria-label={say("reg.filter")}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={b.segItem}
            onClick={() => setFilter(f)}>{say(`sf.${f}`)}</button>))}
      </div>
      <DataTable caption={say("reg.title")} rows={rows}
        rowKey={(x) => x.id} href={(x) => hrefOf("assets", x.id)}
        empty={<p className={s.muted}>{say("reg.none")}</p>}
        columns={[
          { key: "tag", head: say("form.tag"), cell: (x) => x.tag },
          { key: "desc", head: say("form.description"), cell: (x) =>
            x.description },
          { key: "cat", head: say("form.category"), cell: (x) =>
            catName(x.category, a.lang) },
          { key: "loc", head: say("form.location"), cell: (x) =>
            x.location },
          { key: "acq", head: say("form.acquired"), cell: (x) =>
            a.day(x.acquired) },
          { key: "cost", head: say("reg.cost"), end: true, cell: (x) =>
            <Amt n={x.cost} /> },
          { key: "nbv", head: say("reg.nbv"), end: true, cell: (x) =>
            standingOf(w, x) === "disposed" ? "" : <Amt n={nbvOf(w, x)} /> },
          { key: "status", head: say("col.status"), cell: (x) => {
            const st = standingOf(w, x);
            return <Status state={st} word={say(`sf.${st}`)} />;
          } },
        ]}
        totals={{ tag: `${say("reg.count")} ${t.count}`,
          cost: <Amt n={t.cost} />, nbv: <Amt n={t.nbv} /> }} />
    </Page>
  );
}
