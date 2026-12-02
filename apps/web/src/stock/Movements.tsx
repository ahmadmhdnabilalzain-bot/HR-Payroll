import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { useLedger } from "../ledger/sources";
import { Card, StatusChip } from "../ui/kit";
import { Amt, Method, Page, Tabs, WhyLine } from "./Bits";
import type { Item, Movement } from "./model";
import { planMove } from "./plan";
import { isSeed, itemOf, placeOf, voidOf } from "./world";
import { dataText } from "./seedAr";
import type { Stock } from "./useStock";
import s from "./stock.module.css";
import type { WordKey } from "./words";

const idWord = (m: Movement): string => m.id.toUpperCase();

/** The words for a movement: "Stock out, sale". */
export function kindWord(st: Stock, m: Movement): string {
  const base = st.say(`mv.k.${m.kind}` as WordKey);
  return m.reason === "" ? base
    : `${base}, ${st.say(`mv.r.${m.reason}` as WordKey)}`;
}

/** Take a movement back: a reason, then a counter-movement. */
function VoidBox(p: { st: Stock; m: Movement }) {
  const { st, m } = p;
  const { say } = st;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const act = { type: "stk-void" as const, id: m.id, note, date: st.today,
    by: st.me, on: st.today };
  const plan = planMove(st.state.stock, st.state.ledgerLog, act);
  const why = plan.ok || note.trim() === "" ? null : plan.why;
  if (!open) {
    return <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={() => setOpen(true)}>{say("mv.takeBack")}</button>;
  }
  return (
    <div className={s.form}>
      <label className={s.field}>{say("mv.takeBackWhy")}
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className={s.muted}>{say("mv.takeBackNote")}</p>
      <WhyLine why={why} say={say} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!plan.ok} onClick={() => {
            st.act(act);
            toast.show(say("mv.done"));
            setOpen(false);
          }}>{say("mv.takeBackGo")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setOpen(false)}>{say("cancel")}</button>
      </div>
    </div>
  );
}

/** Every movement given, newest first, each with its journal number. */
export function MoveList(p: { st: Stock; moves: readonly Movement[];
  showItem: boolean }) {
  const { st } = p;
  const { say, w } = st;
  const api = useLedger();
  const rows = [...p.moves].reverse();
  if (rows.length === 0) return <p className={s.muted}>{say("mv.none")}</p>;
  return (
    <ul className={s.rows}>
      {rows.map((m) => {
        const item: Item | undefined = itemOf(w, m.itemId);
        const j = api.ledger.byId.get(`auto:stock:mov:${m.id}`);
        const back = voidOf(w, m.id);
        const canVoid = st.canWork && !isSeed(m.id) && m.kind !== "void" &&
          m.xfer === null && back === undefined;
        const at = placeOf(w, m.locId)?.code ?? m.locId;
        const href = item === undefined ? undefined
          : hrefOf("stock", "items", item.id);
        const rowHref = p.showItem ? href : undefined;
        return (
          <LinkItem key={m.id} href={rowHref}>
            <Card container className={s.rowBlock}>
              <div className={s.rowMain}>
                <strong>{kindWord(st, m)}</strong>
                <span className={s.muted}>{say("mv.when", {
                  day: st.day(m.date), id: idWord(m) })}</span>
                {p.showItem && item !== undefined && (
                  <a href={href}>{item.code} {st.nameOf(item)}</a>)}
                <span className={s.muted}>{say("loc.at", { place: at })}
                </span>
                {m.po !== null && <span>{say("loc.po", { no: m.po.no })}
                </span>}
                {m.ref !== "" && <span>{dataText(st.lang, m.ref)}</span>}
                {m.note !== "" && <span>{dataText(st.lang, m.note)}</span>}
                {m.voids !== null && <span className={s.muted}>
                  {say("mv.counters", { id: m.voids.toUpperCase() })}</span>}
                {back !== undefined && <StatusChip tone="neutral">
                  {say("mv.takenBack", { id: back.id.toUpperCase() })}
                </StatusChip>}
              </div>
              <div className={s.rowSide}>
                <span>{m.dir === 1 ? "+" : "−"}{st.num(m.qty)}{" "}
                  {item === undefined ? "" : st.unitOf(item.unit)}</span>
                <Amt n={m.value} />
                {j !== undefined ? (
                  <a className={s.link} href={hrefOf("ledger", "journals",
                    j.id)}>{say("mv.journal", { n: j.number })}</a>
                ) : m.xfer !== null ? <a className={s.link} href={hrefOf(
                  "stock", "transfers", m.xfer)}>{say("loc.xferLink", {
                  id: m.xfer.toUpperCase() })}</a>
                  : <span className={s.muted}>{isSeed(m.id)
                    ? say("mv.history") : say("mv.noJournal")}</span>}
              </div>
              {canVoid && <div className={s.rowActions}>
                <VoidBox st={st} m={m} /></div>}
            </Card>
          </LinkItem>);
      })}
    </ul>
  );
}

const FILTERS = ["all", "in", "out", "adjust", "void", "xfer"] as const;

/** `#/stock/movements`: every movement, with its journal. */
export function MovementsPage(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const [f, setF] = useState<(typeof FILTERS)[number]>("all");
  const rows = w.moves.filter((m) => f === "all" || (f === "xfer"
    ? m.xfer !== null : m.kind === f));
  return (
    <Page title={say("mv.title")}>
      <Tabs at="movements" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("mv.intro")}</p>
      <Card variant="flat" informational>
        <p className={s.methodText}>{say("mv.inNote")}</p>
      </Card>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("stock", "movements", "new")}>{say("mv.add")}</a>
      </div>}
      <div className={b.seg} role="group" aria-label={say("mv.filter")}>
        {FILTERS.filter((k) => k === "all" || f === k ||
          w.moves.some((m) => (k === "xfer" ? m.xfer !== null
            : m.kind === k))).map((k) => (
          <button key={k} type="button" aria-pressed={f === k}
            className={b.segItem}
            onClick={() => setF(k)}>{say(k === "xfer" ? "loc.mfXfer"
              : `mf.${k}` as WordKey)}</button>))}
      </div>
      <MoveList st={st} moves={rows} showItem />
    </Page>
  );
}
