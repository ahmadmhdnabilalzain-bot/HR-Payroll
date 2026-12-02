import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { Amt, AmountInput, Back, Err, Page, Status, Tabs } from "./Bits";
import { CATEGORIES, TAX_CODES, type ProductFields } from "./model";
import { stockPort } from "./ports";
import { cleanProduct, whyNotProduct } from "./rules";
import type { Pos } from "./usePos";
import { fmtBarcode, plainAmt, tryAmt } from "./util";
import { productOf } from "./world";
import s from "./pos.module.css";

/** `#/pos/products`: the till's own price list (prices exclude VAT). */
export function ProductList(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  const rows = w.products.filter((x) => q === "" || [x.name, x.nameAr,
    x.sku, x.barcode].some((v) => v.toLowerCase().includes(q)));
  return (
    <Page title={say("pr.title")}>
      <Tabs at="products" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("pr.intro")}</p>
      <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("pos", "products", "new")}>{say("pr.add")}</a>
      </div>
      <label className={s.field}>{say("till.search")}
        <input type="search" value={text}
          onChange={(e) => setText(e.target.value)} /></label>
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {rows.map((x) => (
            <li key={x.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("pos", "products", x.id)}>
                  <strong>{pos.nameOf(x)}</strong></a>
                <span className={s.muted}>
                  {x.sku} · {fmtBarcode(x.barcode)} ·{" "}
                  {pos.catOf(x)}</span>
                {x.stockCode !== "" && <span className={s.muted}>
                  {say("pr.linked", { code: x.stockCode })}</span>}
              </div>
              <div className={s.rowSide}>
                <Status state={x.active ? "on" : "off"}
                  word={say(x.active ? "pr.on" : "pr.off")} />
                <span><Amt n={x.unitPrice} /> {x.vat}</span>
              </div>
            </li>))}
        </ul>
      </Card>
    </Page>
  );
}

const BLANK: ProductFields = { sku: "", barcode: "", name: "",
  nameAr: "", unitPrice: 0, vat: "SR", stockCode: "", active: true,
  category: "stationery" };

/** `#/pos/products/new` and `#/pos/products/<id>`: add or edit one. */
export function ProductForm(p: { pos: Pos; id: string }) {
  const { pos } = p;
  const { say, w } = pos;
  const cur = p.id === "" ? undefined : productOf(w, p.id);
  const start: ProductFields = cur ?? BLANK;
  const [f, setF] = useState<ProductFields>(start);
  const [price, setPrice] = useState(cur === undefined ? ""
    : plainAmt(cur.unitPrice));
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  if (p.id !== "" && cur === undefined) {
    return <Page title={say("pr.title")}>
      <Tabs at="products" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("pr.gone")}</p></Page>;
  }
  const set = (patch: Partial<ProductFields>): void => {
    setF({ ...f, ...patch });
    setSaved(false);
  };
  const save = (): void => {
    const n = tryAmt(price);
    const fields = cleanProduct({ ...f, unitPrice: n ?? 0 });
    const code = fields.stockCode;
    const why = n === null ? "bad-price"
      : code !== "" && stockPort().present &&
        stockPort().available(pos.state, code) === null ? "stock-code"
        : whyNotProduct(w, fields, p.id);
    if (why !== null) { setErr(say(`why.${why}`)); return; }
    setErr("");
    if (p.id === "") {
      pos.act({ type: "pos-product-add", fields, by: pos.me,
        on: pos.today });
      window.location.hash = hrefOf("pos", "products");
    } else {
      pos.act({ type: "pos-product-edit", id: p.id, fields, by: pos.me });
      setSaved(true);
    }
  };
  return (
    <Page title={say(p.id === "" ? "pr.new" : "pr.edit")}>
      <Tabs at="products" say={say} office={pos.canPrice} />
      <Back say={say} k="pr.back" rest={["products"]} />
      <Card as="div" pad="md" container>
      <div className={s.form}>
        <div className={s.grid2}>
          <label className={s.field}>{say("pr.sku")}
            <input value={f.sku} dir="ltr"
              onChange={(e) => set({ sku: e.target.value
                .toUpperCase() })} /></label>
          <label className={s.field}>{say("pr.barcode")}
            <input value={f.barcode} dir="ltr" inputMode="numeric"
              onChange={(e) => set({ barcode: e.target.value })} /></label>
          <label className={s.field}>{say("pr.name")}
            <input value={f.name}
              onChange={(e) => set({ name: e.target.value })} /></label>
          <label className={s.field}>{say("pr.nameAr")}
            <input value={f.nameAr} dir="rtl"
              onChange={(e) => set({ nameAr: e.target.value })} /></label>
          <AmountInput label={say("pr.price")} value={price}
            onChange={(v) => { setPrice(v); setSaved(false); }} />
          <label className={s.field}>{say("pr.vat")}
            <select value={f.vat} onChange={(e) => set({ vat:
              e.target.value as ProductFields["vat"] })}>
              {TAX_CODES.map((c) => <option key={c} value={c}>
                {say(`tax.${c}`)}</option>)}</select></label>
          <label className={s.field}>{say("pr.category")}
            <select value={f.category} onChange={(e) => set({ category:
              e.target.value as ProductFields["category"] })}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>
                {pos.lang === "ar" ? c.ar : c.en}</option>)}</select>
          </label>
          <label className={s.field}>{say("pr.stockCode")}
            <input value={f.stockCode} dir="ltr"
              onChange={(e) => set({ stockCode: e.target.value
                .toUpperCase() })} /></label>
        </div>
        <p className={s.muted}>{say("pr.stockHelp")}</p>
        <label className={s.check}>
          <input type="checkbox" checked={f.active}
            onChange={(e) => set({ active: e.target.checked })} />
          {say("pr.active")}</label>
        <Err text={err} />
        {saved && <p role="status">{say("pr.saved")}</p>}
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{say("pr.save")}</button>
      </div>
      </Card>
    </Page>
  );
}
