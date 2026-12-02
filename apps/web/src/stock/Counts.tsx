import { useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf, navigate } from "../demo/route";
import { useLedger } from "../ledger/sources";
import b from "../ui/button.module.css";
import { Card, StatTile, StatusChip, type KitTone } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, Page, Tabs, WhyLine } from "./Bits";
import { countLines, countVarianceValue, movesSince, planClose,
  planStart, lineWhy, stockedAt, type CountLineView } from "./counts";
import { lineExplanation } from "./explainCount";
import type { Count } from "./model";
import { kindWord } from "./Movements";
import { dataText } from "./seedAr";
import type { Stock } from "./useStock";
import type { WordKey } from "./words";
import { itemOf, placeOf } from "./world";
import { Guide } from "../ui/templates";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";

const placeName = (st: Stock, id: string): string => {
  const p = placeOf(st.w, id);
  return p === undefined ? id
    : `${p.code} ${st.lang === "ar" && p.nameAr !== "" ? p.nameAr : p.name}`;
};

/** The tone of each count status word. */
const TONE: Record<Count["status"], KitTone> = { open: "info",
  closed: "positive", cancelled: "neutral" };

const doneOf = (c: Count): number => c.lines.filter((l) =>
  l.counted !== null).length;

function CountList(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const rows = [...w.counts].reverse();
  return (
    <Page title={say("cnt.title")}>
      <Tabs at="counts" say={say} />
      <p className={s.muted}>{say("cnt.intro")}</p>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("stock", "counts", "new")}>{say("cnt.start")}</a>
      </div>}
      {rows.length === 0 && (
        <Guide title={say("cnt.none")} why={say("cnt.noneWhy")}
          steps={[say("cnt.noneS1"), say("cnt.noneS2"), say("cnt.noneS3")]}
          way={{ label: say("cnt.noneWay"), href: hrefOf("stock", "items") }} />
      )}
      <ul className={o.list}>
        {rows.map((c) => {
          const href = hrefOf("stock", "counts", c.id);
          const units = countLines(w, c).reduce((n, l) =>
            n + (l.variance ?? 0), 0);
          return (
            <LinkItem key={c.id} href={href} className={o.rowItem}>
              <Card container pad="sm">
                <div className={o.rowBody}>
                  <div className={o.rowMain}>
                    <a href={href}><strong>{c.id.toUpperCase()}</strong></a>
                    <span>{say("cnt.row", { place: placeName(st, c.locId),
                      day: st.day(c.date), done: st.num(doneOf(c)),
                      total: st.num(c.lines.length) })}</span>
                  </div>
                  <div className={o.rowSide}>
                    <StatusChip tone={TONE[c.status]}>
                      {say(`cnt.s.${c.status}` as WordKey)}</StatusChip>
                    <span className={s.muted}>{say("cnt.varUnits",
                      { n: st.num(units) })}</span>
                  </div>
                </div>
              </Card>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}

function CountStart(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const toast = useToast();
  const [locId, setLocId] = useState(w.places[0]?.id ?? "");
  const [off, setOff] = useState<string[]>([]);
  const [extra, setExtra] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const base = stockedAt(w, locId).filter((id) => !off.includes(id));
  const ids = [...base, ...extra.filter((id) => !base.includes(id))];
  const shown = [...new Set([...stockedAt(w, locId), ...extra])];
  const act = { type: "stk-count-start" as const, locId, itemIds: ids,
    date: st.today, note, by: st.me, on: st.today };
  const plan = planStart(st.state.stock, act);
  const go = (): void => {
    if (!plan.ok) return;
    st.act(act);
    toast.show(say("cnt.started"));
    navigate("stock", "counts", plan.count.id);
  };
  const toggle = (id: string): void => setOff(off.includes(id)
    ? off.filter((x) => x !== id) : [...off, id]);
  const more = w.items.filter((i) => !shown.includes(i.id));
  return (
    <Page title={say("cnt.newTitle")}>
      <Tabs at="counts" say={say} />
      <p className={s.muted}><a href={hrefOf("stock", "counts")}>
        {say("cnt.back")}</a></p>
      <Card variant="flat" informational>
        <p className={o.noteText}>{say("cnt.banner")}</p>
      </Card>
      <Card container>
        <div className={s.form}>
          <label className={s.field}>{say("cnt.place")}
            <select value={locId} onChange={(e) => {
              setLocId(e.target.value);
              setOff([]);
              setExtra([]);
            }}>
              {w.places.map((x) => <option key={x.id} value={x.id}>
                {placeName(st, x.id)}</option>)}
            </select></label>
          <fieldset className={s.form}>
            <legend>{say("cnt.items")}</legend>
            <p className={s.muted}>{say("cnt.itemsNote")}</p>
            <ul className={s.checks}>
              {shown.map((id) => {
                const i = itemOf(w, id);
                return i === undefined ? null : (
                  <li key={id}><label>
                    <input type="checkbox" checked={ids.includes(id)}
                      onChange={() => extra.includes(id)
                        ? setExtra(extra.filter((x) => x !== id))
                        : toggle(id)} />{" "}
                    {i.code} {st.nameOf(i)}</label></li>);
              })}
            </ul>
          </fieldset>
          <label className={s.field}>{say("cnt.addMore")}
            <select value="" onChange={(e) => {
              if (e.target.value !== "") setExtra([...extra, e.target.value]);
            }}>
              <option value="">{say("cnt.addNone")}</option>
              {more.map((i) => <option key={i.id} value={i.id}>
                {i.code} {st.nameOf(i)}</option>)}
            </select></label>
          <label className={s.field}>{say("cnt.note")}
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <p className={s.muted}>{say("cnt.freezeNote")}</p>
          <WhyLine why={plan.ok ? null : plan.why} say={say} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!plan.ok || !st.canWork} onClick={go}>
              {say("cnt.startGo")}</button>
          </div>
        </div>
      </Card>
    </Page>
  );
}

const signed = (n: number, st: Stock): string => `${n > 0 ? "+" : n < 0
  ? "−" : ""}${st.num(Math.abs(n))}`;

function LineBox(p: { st: Stock; c: Count; v: CountLineView;
  draft: string; setDraft: (t: string) => void; save: () => void }) {
  const { st, c, v } = p;
  const { say, w } = st;
  const api = useLedger();
  const item = itemOf(w, v.itemId);
  if (item === undefined) return null;
  const named = { ...item, name: st.nameOf(item) };
  const unit = st.unitOf(item.unit);
  const open = c.status === "open";
  const moves = movesSince(w, c, v.itemId);
  const typed = p.draft.trim() === "" ? null : Number(p.draft);
  const bad = typed !== null && lineWhy(st.state.stock, c.id, v.itemId,
    typed) !== null;
  const shownCounted = open && typed !== null && !bad ? typed : v.counted;
  const live: CountLineView = shownCounted === v.counted ? v
    : { ...v, counted: shownCounted, variance: shownCounted === null
      ? null : shownCounted - v.snap };
  const variance = live.variance;
  const expected = v.snap + v.since;
  const j = v.move === null ? undefined
    : api.ledger.byId.get(`auto:stock:mov:${v.move.id}`);
  const ex = (text: string) => <Explainable explanation={lineExplanation(
    say, named, live, moves)}>{text}</Explainable>;
  return (
    <Card as="li" container pad="md">
      <div className={o.lineStack}>
        <strong>{item.code} {st.nameOf(item)}</strong>
        <div className={o.figs3}>
          <StatTile label={say("cnt.snap")} value={`${st.num(v.snap)} ${unit}`}
            flat />
          <StatTile label={say("cnt.expected")} value={
            ex(`${st.num(expected)} ${unit}`)} />
          <StatTile label={say("cnt.var")} value={variance === null ? "–"
            : ex(`${signed(variance, st)} ${unit}`)} />
        </div>
        <div>
          <strong>{say("cnt.since")}</strong>
          {moves.length === 0 ? <p className={s.muted}>
            {say("cnt.sinceNone")}</p> : (
            <ul className={s.checks}>
              {moves.map((m) => <li key={m.id}>
                {m.id.toUpperCase()}: {kindWord(st, m)}, {st.day(m.date)}:{" "}
                {m.dir === 1 ? "+" : "−"}{st.num(m.qty)} {unit}</li>)}
            </ul>)}
          {v.since !== 0 && <Card variant="flat" informational pad="sm">
            <p className={o.noteText}>{say("cnt.sinceNet",
              { n: signed(v.since, st), now: st.num(v.systemNow) })}</p>
          </Card>}
        </div>
        {open ? (
          <div className={s.actions}>
            <label className={s.field}>{say("cnt.lineLabel",
              { code: item.code })}
              <input inputMode="numeric" dir="ltr" value={p.draft}
                onChange={(e) => p.setDraft(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={!st.canWork || typed === null || bad}
              onClick={p.save}>{say("cnt.save")}</button>
          </div>) : (
          <p>{say("cnt.counted")}: {v.counted === null ? "–"
            : st.num(v.counted)} {unit}</p>)}
        {bad && <WhyLine why="count-bad" say={say} />}
        {open && <p className={s.muted}><strong>{say("cnt.will")}</strong>
          {": "}{variance === null ? say("cnt.willWait")
            : variance === 0 ? say("cnt.willNone")
              : say(variance > 0 ? "cnt.willUp" : "cnt.willDown",
                { n: st.num(Math.abs(variance)) })}
          {variance !== null && shownCounted !== null && " " +
            say("cnt.after") + ": " + st.num(shownCounted + v.since)}</p>}
        {!open && c.status === "closed" && (
          <p>{say("cnt.value")}:{" "}
            {v.move === null ? say("cnt.noAdjust") : (<>
              {v.move.dir === 1 ? "+" : "−"}<Amt n={Math.abs(
                countVarianceValue(v))} />{" "}
              <span className={s.muted}>{say("cnt.move",
                { id: v.move.id.toUpperCase() })}</span>{" "}
              {j !== undefined ? <a className={s.link} href={hrefOf("ledger",
                "journals", j.id)}>{say("cnt.journal", { n: j.number })}</a>
                : <span className={s.muted}>{say("cnt.noJournal")}</span>}
            </>)}</p>)}
      </div>
    </Card>
  );
}

function CountSheet(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w } = st;
  const toast = useToast();
  const c = w.counts.find((x) => x.id === p.id);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  if (c === undefined) return (
    <Page title={say("cnt.title")}><Tabs at="counts" say={say} />
      <WhyLine why="count-gone" say={say} />
      <p><a href={hrefOf("stock", "counts")}>{say("cnt.back")}</a></p>
    </Page>);
  const views = countLines(w, c);
  const open = c.status === "open";
  const draftOf = (id: string, was: number | null): string =>
    drafts[id] ?? (was === null ? "" : String(was));
  const saveOne = (itemId: string): void => {
    const n = Number(draftOf(itemId, null));
    st.act({ type: "stk-count-line", id: c.id, itemId, counted: n,
      by: st.me, on: st.today });
    setDrafts(({ [itemId]: _gone, ...rest }) => rest);
    toast.show(say("cnt.saved"));
  };
  const changed = views.filter((v) => open && drafts[v.itemId] !== undefined
    && drafts[v.itemId]!.trim() !== "" && lineWhy(st.state.stock, c.id,
    v.itemId, Number(drafts[v.itemId])) === null);
  const saveAll = (): void => {
    for (const v of changed) {
      st.act({ type: "stk-count-line", id: c.id, itemId: v.itemId,
        counted: Number(drafts[v.itemId]), by: st.me, on: st.today });
    }
    setDrafts({});
    toast.show(say("cnt.saved"));
  };
  const plan = planClose(st.state.stock, st.state.ledgerLog, c.id,
    st.today, st.me, st.today);
  const itemName = (id: string): string => {
    const i = itemOf(w, id);
    return i === undefined ? id : `${i.code} ${st.nameOf(i)}`;
  };
  const reason = plan.ok ? "" : say(`why.${plan.why}` as WordKey);
  const blocked = plan.ok ? "" : plan.itemId === ""
    ? say("cnt.blockedGeneral", { why: reason })
    : say("cnt.blocked", { item: itemName(plan.itemId), why: reason });
  return (
    <Page title={say("cnt.sheet", { id: c.id.toUpperCase() })}>
      <Tabs at="counts" say={say} />
      <p className={s.muted}><a href={hrefOf("stock", "counts")}>
        {say("cnt.back")}</a></p>
      <p>{say("cnt.head", { place: placeName(st, c.locId),
        day: st.day(c.date), status: say(`cnt.s.${c.status}` as WordKey) })}
      </p>
      {c.note !== "" && <p className={s.muted}>{dataText(st.lang, c.note)}</p>}
      {open && <Card variant="flat" informational>
        <p className={o.noteText}>{say("cnt.banner")}</p>
      </Card>}
      {c.status === "closed" && <p className={s.muted}>
        {say("cnt.closedOn", { day: st.day(c.closed) })}</p>}
      {c.status === "cancelled" && <p className={s.muted}>
        {say("cnt.cancelledOn", { day: st.day(c.closed) })}</p>}
      {!st.canWork && <p className={s.muted}>{say("cnt.noWork")}</p>}
      <ul className={o.list}>
        {views.map((v) => <LineBox key={v.itemId} st={st} c={c} v={v}
          draft={draftOf(v.itemId, v.counted)}
          setDraft={(t) => setDrafts({ ...drafts, [v.itemId]: t })}
          save={() => saveOne(v.itemId)} />)}
      </ul>
      {open && (
        <Card container>
          <div className={s.form}>
            <p className={s.muted}>{say("cnt.closeNote")}</p>
            {!plan.ok && <p className={s.error} role="status">{blocked}</p>}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={!st.canWork || changed.length === 0}
                onClick={saveAll}>{say("cnt.saveAll")}</button>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!st.canWork || !plan.ok} onClick={() => {
                  st.act({ type: "stk-count-close", id: c.id,
                    date: st.today, by: st.me, on: st.today });
                  toast.show(say("cnt.closed"));
                }}>{say("cnt.close")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={!st.canWork} onClick={() => {
                  st.act({ type: "stk-count-cancel", id: c.id,
                    date: st.today, by: st.me, on: st.today });
                  toast.show(say("cnt.cancelled"));
                }}>{say("cnt.cancel")}</button>
            </div>
          </div>
        </Card>)}
    </Page>
  );
}

/** `#/stock/counts`: the list, `new`, or one count's sheet. */
export function CountsPage(p: { st: Stock; rest: string[] }) {
  const first = p.rest[0];
  if (first === undefined) return <CountList st={p.st} />;
  if (first === "new") return <CountStart st={p.st} />;
  return <CountSheet st={p.st} id={first} />;
}
