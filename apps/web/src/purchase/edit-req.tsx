import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { EXPENSE_ACCOUNTS } from "../payables/chart";
import { newKey } from "../payables/util";
import { AmountInput, plainAmt, tryAmt } from "./Bits";
import { MAX_LINES } from "./helpers";
import { parseQty, qtyText, type LineInput } from "./lines-req";
import type { WantLine } from "./model";
import { stockPort } from "./ports";
import type { Pur } from "./usePur";
import type { Say } from "./words";
import s from "../payables/payables.module.css";

/**
 * The lines editor shared by the requisition form and a request for
 * quotes made from scratch. Text as typed; `readLines` turns it into
 * checked inputs or the messages, in words, of what is wrong.
 */
export interface LineText { key: string; description: string; qty: string;
  unit: string; account: string; itemId: string }

export const blankLine = (): LineText => ({ key: newKey(), description: "",
  qty: "", unit: "", account: "", itemId: "" });

export const textOf = (ls: readonly WantLine[]): LineText[] =>
  ls.length === 0 ? [blankLine()] : ls.map((l) => ({ key: newKey(),
    description: l.description, qty: qtyText(l.qtyMilli),
    unit: l.estUnitFils === 0 ? "" : plainAmt(l.estUnitFils),
    account: l.account, itemId: l.itemId ?? "" }));

export function readLines(ls: readonly LineText[], say: Say):
  { lines: LineInput[]; errors: string[] } {
  const errors: string[] = [];
  if (ls.length === 0 || ls.length > MAX_LINES) {
    errors.push(say("req.v.lines", { n: MAX_LINES }));
  }
  const lines = ls.map((l, i): LineInput => {
    const n = i + 1;
    const qty = parseQty(l.qty);
    const unit = l.unit.trim() === "" ? 0 : tryAmt(l.unit);
    if (l.description.trim() === "") errors.push(say("req.v.desc", { n }));
    if (qty === null) errors.push(say("req.v.qty", { n }));
    if (unit === null) errors.push(say("req.v.unit", { n }));
    if (l.account === "") errors.push(say("req.v.account", { n }));
    return { description: l.description, qtyMilli: qty ?? 0,
      estUnitFils: unit ?? 0, account: l.account,
      itemId: stockPort().on && l.itemId.trim() !== "" ? l.itemId.trim()
        : null };
  });
  return { lines, errors };
}

export function LinesEditor(p: { pur: Pur; lines: LineText[];
  onChange: (ls: LineText[]) => void }) {
  const { say, lang } = p.pur;
  const stock = stockPort().on;
  const set = (key: string, patch: Partial<LineText>): void =>
    p.onChange(p.lines.map((l) => l.key === key ? { ...l, ...patch } : l));
  return (
    <>
      <SectionHeader title={say("req.lines")} />
      {p.lines.map((l, i) => (
        <Card key={l.key} variant="flat" container>
          <label className={s.field}>{say("req.lDesc", { n: i + 1 })}
            <input value={l.description} maxLength={200} onChange={(e) =>
              set(l.key, { description: e.target.value })} /></label>
          <div className={s.grid2}>
            <label className={s.field}>{say("req.lQty")}
              <input value={l.qty} inputMode="decimal" dir="ltr"
                onChange={(e) => set(l.key, { qty: e.target.value })} />
            </label>
            <AmountInput label={say("req.lUnit")} value={l.unit}
              onChange={(v) => set(l.key, { unit: v })} />
            <label className={s.field}>{say("req.lAccount")}
              <select value={l.account} onChange={(e) =>
                set(l.key, { account: e.target.value })}>
                <option value="">{say("req.pick")}</option>
                {EXPENSE_ACCOUNTS.map((a) => <option key={a.code}
                  value={a.code}>{a.code}: {a[lang]}</option>)}
              </select></label>
            {stock && <label className={s.field}>{say("req.lItem")}
              <input value={l.itemId} dir="ltr" onChange={(e) =>
                set(l.key, { itemId: e.target.value })} /></label>}
          </div>
          {p.lines.length > 1 && <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => p.onChange(p.lines.filter((x) =>
                x.key !== l.key))}>{say("req.lRemove", { n: i + 1 })}
            </button></div>}
        </Card>))}
      {p.lines.length < MAX_LINES && <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => p.onChange([...p.lines, blankLine()])}>
          {say("req.lAdd")}</button></div>}
    </>
  );
}

/** Search text and filter, kept for the list while it is open. */
export function useListFilter<F extends string>(first: F) {
  const [filter, setFilter] = useState<F>(first);
  const [q, setQ] = useState("");
  const match = (...texts: string[]): boolean => {
    const t = q.trim().toLowerCase();
    return t === "" || texts.some((x) => x.toLowerCase().includes(t));
  };
  return { filter, setFilter, q, setQ, match };
}
