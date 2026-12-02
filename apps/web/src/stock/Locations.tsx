import { useState } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Method, Page, Tabs, WhyLine } from "./Bits";
import { avgExplanation, qtyExplanation, totalExplanation,
  valueExplanation } from "./explain";
import { PLACE_KINDS, type Place, type PlaceFields, type PlaceKind }
  from "./model";
import { isSeedPlace, placeLabel, placeUsed, planPlace }
  from "./places";
import type { Stock } from "./useStock";
import { freeQty, valuationByPlace, type PlaceRow } from "./world";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";
import type { WordKey } from "./words";

const kindWord = (st: Stock, k: PlaceKind): string =>
  st.say(`loc.kind.${k}` as WordKey);

/** The places in tree order: each warehouse, what is inside it, and so
 * on, with how deep each one sits. */
function treeOf(places: readonly Place[]): { p: Place; depth: number }[] {
  const out: { p: Place; depth: number }[] = [];
  const walk = (parent: string | null, depth: number): void => {
    for (const p of places.filter((x) => x.parent === parent)) {
      out.push({ p, depth });
      walk(p.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

/** Items on hand and their value, held directly at a place. */
const holdings = (rows: readonly PlaceRow[], id: string): PlaceRow[] =>
  rows.filter((r) => r.place.id === id && r.qty > 0);

function PlaceList(p: { st: Stock }) {
  const { st } = p;
  const { say, w, lang } = st;
  const all = valuationByPlace(w, st.today);
  return (
    <Page title={say("loc.title")}>
      <Tabs at="locations" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("loc.intro")}</p>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("stock", "locations", "new")}>{say("loc.add")}</a>
      </div>}
      <ul className={o.list} aria-label={say("loc.tree")}>
        {treeOf(w.places).map(({ p: pl, depth }) => {
          const held = holdings(all, pl.id);
          const up = w.places.find((x) => x.id === pl.parent);
          return (
            <LinkItem key={pl.id} className={`${o.rowItem} ${o.locRow}`}
              href={hrefOf("stock", "locations", pl.id)}
              data-depth={depth}>
              <Card container pad="sm">
                <div className={o.rowBody}>
                  <div className={o.rowMain}>
                    <strong>{placeLabel(pl, lang)}</strong>
                    <span className={s.muted}>{kindWord(st, pl.kind)}
                      {up === undefined ? "" : ` · ${say("loc.inside",
                        { place: up.code })}`}</span>
                  </div>
                  <div className={o.rowSide}>
                    <span>{say("loc.count", { n: st.num(held.length) })}</span>
                    <Amt n={held.reduce((n, r) => n + r.value, 0)} />
                  </div>
                </div>
              </Card>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}

function PlacePage(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w, lang } = st;
  const pl = w.places.find((x) => x.id === p.id);
  if (pl === undefined) {
    return <Page title={say("loc.title")}><Tabs at="locations" say={say} />
      <p className={s.muted}>{say("loc.gone")}</p></Page>;
  }
  const rows = valuationByPlace(w, st.today)
    .filter((r) => r.place.id === pl.id);
  const live = rows.filter((r) => r.qty > 0);
  const total = live.reduce((n, r) => n + r.value, 0);
  const first = live[0]?.item.id ?? "-";
  const moveHref = (item: string): string => hrefOf("stock", "transfers",
    "new", item, pl.id);
  const totalX = totalExplanation(say, live);
  return (
    <Page title={placeLabel(pl, lang)}>
      <Tabs at="locations" say={say} />
      <Method say={say} />
      {crumb(st, "loc.back", ["locations"])}
      <Card variant="flat" container>
        <ul className={o.facts}>
          <li><strong>{say("loc.f.kind")}</strong> {kindWord(st, pl.kind)}</li>
          {pl.parent !== null && <li><strong>{say("loc.f.parent")}</strong>{" "}
            <a href={hrefOf("stock", "locations", pl.parent)}>
              {w.places.find((x) => x.id === pl.parent)?.code}</a></li>}
        </ul>
      </Card>
      <div className={o.figs}>
        <StatTile label={say("loc.items")} value={st.num(live.length)} />
        <StatTile label={say("loc.total")} sub={say("loc.direct")} value={
          <Explainable explanation={{ ...totalX,
            id: `${totalX.id}:${pl.id}` }}><Amt n={total} />
          </Explainable>} />
      </div>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`} href={moveHref(first)}>
          {say("loc.xferFrom")}</a>
        {isSeedPlace(pl.id) ? <span className={s.muted}>
          {say("loc.readOnly")}</span> : <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("stock", "locations", pl.id, "edit")}>
          {say("loc.edit")}</a>}
      </div>}
      <Card container>
        <div className={o.stack}>
          <SectionHeader level={2} title={say("loc.stockTitle")} />
          {rows.length === 0 && <p className={s.muted}>{say("loc.noStock")}</p>}
          {rows.length > 0 && <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr>
                <th>{say("loc.col.item")}</th><th className={s.num}>
                  {say("loc.col.qty")}</th><th className={s.num}>
                  {say("loc.col.avg")}</th><th className={s.num}>
                  {say("loc.col.value")}</th><th className={s.num}>
                  {say("loc.col.reserved")}</th><th className={s.num}>
                  {say("loc.col.free")}</th></tr></thead>
              <tbody>
                {rows.map((r) => <PlaceStockRow key={r.item.id} st={st}
                  r={r} />)}
              </tbody>
            </table></div>}
        </div>
      </Card>
    </Page>
  );
}

/** One item at one place: units, average, value, held and free, each
 * with its working. */
function PlaceStockRow(p: { st: Stock; r: PlaceRow }) {
  const { st, r } = p;
  const { say, w } = st;
  const moves = w.moves.filter((m) => m.itemId === r.item.id &&
    m.locId === r.place.id);
  const named = { ...r.item, name: st.nameOf(r.item) };
  const at = (e: Explanation): Explanation =>
    ({ ...e, id: `${e.id}:${r.place.id}` });
  return (
    <tr>
      <td><a href={hrefOf("stock", "items", r.item.id)}>{r.item.code}</a>
        {" "}{st.nameOf(r.item)}</td>
      <td className={s.num}><Explainable explanation={at(
        qtyExplanation(say, named, moves))}>{st.num(r.qty)}</Explainable>
        {" "}{st.unitOf(r.item.unit)}</td>
      <td className={s.num}><Explainable explanation={at(
        avgExplanation(say, named, moves))}><Amt n={r.avg} /></Explainable>
      </td>
      <td className={s.num}><Explainable explanation={at(
        valueExplanation(say, named, moves))}><Amt n={r.value} />
      </Explainable></td>
      <td className={s.num}>{st.num(r.reserved)}</td>
      <td className={s.num}>{st.num(freeQty(w, r.item.id, st.today,
        r.place.id))}</td>
    </tr>
  );
}

/** Add a place, or change a demo-made one. */
function PlaceForm(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w, lang } = st;
  const toast = useToast();
  const was = w.places.find((x) => x.id === p.id);
  const [f, setF] = useState<PlaceFields>({ code: was?.code ?? "",
    name: was?.name ?? "", nameAr: was?.nameAr ?? "",
    kind: was?.kind ?? "location", parent: was?.parent ?? null });
  const stock = st.state.stock;
  const act = p.id === "" ? { type: "stk-place-add" as const, fields: f,
    by: st.me, on: st.today } : { type: "stk-place-edit" as const,
    id: p.id, fields: f, by: st.me };
  const plan = planPlace(stock, act);
  const locked = p.id !== "" && placeUsed(stock, p.id);
  const touched = f.code !== "" || f.name !== "";
  if (p.id !== "" && (was === undefined || isSeedPlace(p.id))) {
    return <Page title={say("loc.title")}><Tabs at="locations" say={say} />
      {crumb(st, "loc.back", ["locations"])}
      <p className={s.muted}>{say(was === undefined ? "loc.gone"
        : "loc.readOnly")}</p></Page>;
  }
  const want: PlaceKind[] = f.kind === "location" ? ["warehouse"]
    : ["warehouse", "location"];
  const parents = w.places.filter((x) => want.includes(x.kind) &&
    x.id !== p.id);
  const set = (patch: Partial<PlaceFields>): void =>
    setF({ ...f, ...patch });
  const save = (): void => {
    if (!plan.ok) return;
    st.act(act);
    toast.show(say("loc.saved"));
    navigate("stock", "locations", p.id === "" ? `place-${
      stock.next.place}` : p.id);
  };
  return (
    <Page title={say(p.id === "" ? "loc.add" : "loc.edit")}>
      <Tabs at="locations" say={say} />
      {crumb(st, "loc.back", ["locations"])}
      <Card container>
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>{say("loc.f.code")}
            <input value={f.code} dir="ltr" onChange={(e) =>
              set({ code: e.target.value })} /></label>
          <label className={s.field}>{say("loc.f.name")}
            <input value={f.name} onChange={(e) =>
              set({ name: e.target.value })} /></label>
          <label className={s.field}>{say("loc.f.nameAr")}
            <input value={f.nameAr} dir="rtl" onChange={(e) =>
              set({ nameAr: e.target.value })} /></label>
          <label className={s.field}>{say("loc.f.kind")}
            <select value={f.kind} disabled={locked} onChange={(e) =>
              set({ kind: e.target.value as PlaceKind, parent: null })}>
              {PLACE_KINDS.map((k) => <option key={k} value={k}>
                {kindWord(st, k)}</option>)}
            </select></label>
          {f.kind !== "warehouse" && <label className={s.field}>
            {say("loc.f.parent")}
            <select value={f.parent ?? ""} disabled={locked}
              onChange={(e) => set({ parent: e.target.value === "" ? null
                : e.target.value })}>
              <option value="">{say("loc.pick")}</option>
              {parents.map((x) => <option key={x.id} value={x.id}>
                {placeLabel(x, lang)}</option>)}
            </select></label>}
          {locked && <p className={s.muted}>{say("loc.locked")}</p>}
          <WhyLine why={touched && !plan.ok ? plan.why : null} say={say} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!plan.ok}>{say("loc.save")}</button>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("stock", "locations")}>{say("cancel")}</a>
          </div>
        </form>
      </Card>
    </Page>
  );
}

/** `#/stock/locations[/new | /<id>[/edit]]`. */
export function LocationsPage(p: { st: Stock; rest: string[] }) {
  const [a, b2] = p.rest;
  if (a === undefined) return <PlaceList st={p.st} />;
  if (a === "new") return <PlaceForm st={p.st} id="" />;
  return b2 === "edit" ? <PlaceForm st={p.st} id={a} />
    : <PlacePage st={p.st} id={a} />;
}
