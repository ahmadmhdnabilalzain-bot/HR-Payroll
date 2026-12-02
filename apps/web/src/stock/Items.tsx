import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Method, Page, Tabs, WhyLine } from "./Bits";
import { CATS, UNITS, type CatId, type ItemFields, type UnitId }
  from "./model";
import { itemFieldsOk, type Why } from "./plan";
import { lowList } from "./reorder";
import { valuation } from "./world";
import type { Stock } from "./useStock";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";

/** `#/stock/items`: every item, with what is on hand. */
export function ItemList(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CatId | "">("");
  const catName = (id: string): string => {
    const c = CATS.find((x) => x.id === id);
    return c === undefined ? id : st.lang === "ar" ? c.ar : c.en;
  };
  const lowIds = new Set(lowList(st.state, w, st.today)
    .map((r) => r.row.item.id));
  const all = valuation(w, st.today);
  const rows = all.filter((r) => {
    const t = q.trim().toLowerCase();
    return (cat === "" || r.item.cat === cat) && (t === "" ||
      `${r.item.code} ${r.item.name} ${r.item.nameAr}`
        .toLowerCase().includes(t));
  });
  return (
    <Page title={say("items.title")}>
      <Tabs at="items" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("items.intro")}</p>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("stock", "items", "new")}>{say("items.add")}</a>
      </div>}
      <label className={s.field}>{say("items.search")}
        <input value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div role="group" aria-label={say("items.catFilter")}
        className={o.catChips}>
        {([["", say("items.catAll"), all.length],
          ...CATS.map((c) => [c.id, catName(c.id), all.filter((r) =>
            r.item.cat === c.id).length] as const)] as const)
          .map(([id, name, n]) => (
            <button key={id} type="button" aria-pressed={cat === id}
              className={o.catChip}
              onClick={() => setCat(id as CatId | "")}>
              {say("items.catChip", { name, n: st.num(n) })}</button>))}
      </div>
      {rows.length === 0 && <p className={s.muted}>{say("items.none")}</p>}
      <ul className={o.list}>
        {rows.map((r) => {
          const href = hrefOf("stock", "items", r.item.id);
          const low = lowIds.has(r.item.id);
          return (
            <LinkItem key={r.item.id} href={href} className={o.rowItem}>
              <Card container pad="sm">
                <div className={o.rowBody}>
                  <div className={o.rowMain}>
                    <a href={href}><strong>{r.item.code}</strong></a>
                    <span>{st.nameOf(r.item)}</span>
                    <span className={s.muted}>{catName(r.item.cat)}</span>
                    <span className={s.muted}>{say("items.onHand", {
                      n: st.num(r.qty), unit: st.unitOf(r.item.unit) })}</span>
                  </div>
                  <div className={o.rowSide}>
                    {low && <StatusChip tone="attention">
                      {say("items.low")}</StatusChip>}
                    <Amt n={r.value} />
                  </div>
                </div>
              </Card>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}

const blank = (): ItemFields => ({ code: "", name: "", nameAr: "",
  unit: "each", cat: "office", reorder: 0, max: 0, note: "" });

/** `#/stock/items/new` and `#/stock/items/<id>/edit`. */
export function ItemForm(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w } = st;
  const toast = useToast();
  const was = w.items.find((i) => i.id === p.id);
  const [f, setF] = useState<ItemFields>(was === undefined ? blank()
    : { code: was.code, name: was.name, nameAr: was.nameAr, unit: was.unit,
      cat: was.cat, reorder: was.reorder, max: was.max, note: was.note });
  const [level, setLevel] = useState(String(f.reorder));
  const lv = /^\d{1,7}$/.test(level.trim()) ? Number(level) : -1;
  const [top, setTop] = useState(String(f.max));
  const mx = /^\d{1,7}$/.test(top.trim()) ? Number(top) : -1;
  const next = { ...f, reorder: lv, max: mx };
  const r = itemFieldsOk(st.state.stock, next, p.id);
  const touched = f.code !== "" || f.name !== "";
  const why: Why | null = r.ok ? null : r.why;
  const locked = was !== undefined && w.moves.some((m) =>
    m.itemId === was.id);
  if (p.id !== "" && was === undefined) {
    return <Page title={say("items.title")}><Tabs at="items" say={say} />
      <p className={s.muted}>{say("item.gone")}</p></Page>;
  }
  const save = (): void => {
    if (!r.ok) return;
    if (was === undefined) {
      const id = `item-${st.state.stock.next.item}`;
      st.act({ type: "stk-item-add", fields: next, by: st.me,
        on: st.today });
      toast.show(say("items.added"));
      navigate("stock", "items", id);
    } else {
      st.act({ type: "stk-item-edit", id: was.id, fields: next,
        by: st.me });
      toast.show(say("items.saved"));
      navigate("stock", "items", was.id);
    }
  };
  return (
    <Page title={say(was === undefined ? "items.addTitle"
      : "items.editTitle")}>
      <Tabs at="items" say={say} />
      <Method say={say} />
      {crumb(st, "items.back", ["items"])}
      <Card container>
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>{say("items.code")}
            <input value={f.code} dir="ltr" onChange={(e) =>
              setF({ ...f, code: e.target.value })} /></label>
          <label className={s.field}>{say("items.name")}
            <input value={f.name} onChange={(e) =>
              setF({ ...f, name: e.target.value })} /></label>
          <label className={s.field}>{say("items.nameAr")}
            <input value={f.nameAr} dir="rtl" onChange={(e) =>
              setF({ ...f, nameAr: e.target.value })} /></label>
          <label className={s.field}>{say("items.unit")}
            <select value={f.unit} disabled={locked} onChange={(e) =>
              setF({ ...f, unit: e.target.value as UnitId })}>
              {UNITS.map((u) => <option key={u.id} value={u.id}>
                {st.unitOf(u.id)}</option>)}
            </select></label>
          <label className={s.field}>{say("items.cat")}
            <select value={f.cat} onChange={(e) =>
              setF({ ...f, cat: e.target.value as CatId })}>
              {CATS.map((c) => <option key={c.id} value={c.id}>
                {st.lang === "ar" ? c.ar : c.en}</option>)}
            </select></label>
          {locked && <p className={s.muted}>{say("items.unitLocked")}</p>}
          <label className={s.field}>{say("items.reorder")}
            <input value={level} inputMode="numeric" dir="ltr"
              onChange={(e) => setLevel(e.target.value)} /></label>
          <p className={s.muted}>{say("items.reorderNote")}</p>
          <label className={s.field}>{say("reo.itemMax")}
            <input value={top} inputMode="numeric" dir="ltr"
              onChange={(e) => setTop(e.target.value)} /></label>
          <p className={s.muted}>{say("reo.itemMaxNote")}</p>
          <label className={s.field}>{say("items.note")}
            <input value={f.note} onChange={(e) =>
              setF({ ...f, note: e.target.value })} /></label>
          <WhyLine why={touched ? why : null} say={say} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={why !== null}>{say("items.save")}</button>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("stock", "items", ...(was === undefined ? []
                : [was.id]))}>{say("cancel")}</a>
          </div>
        </form>
      </Card>
    </Page>
  );
}
