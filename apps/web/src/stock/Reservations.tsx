import { useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile, StatusChip, type KitTone }
  from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { crumb, Method, Page, Tabs, WhyLine } from "./Bits";
import { DEFAULT_LOC, type Place, type Reservation } from "./model";
import { freeAt, planRes, type ResAction } from "./reserve";
import { freeExplanation, heldExplanation } from "./explainRes";
import { tryQty } from "./util";
import { dataText } from "./seedAr";
import type { Stock } from "./useStock";
import { isLive, itemOf, placeOf, positionOf, reservedQty }
  from "./world";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";
import type { WordKey } from "./words";
import { Empty } from "../ui/templates";

const FILTERS = ["held", "expired", "used", "released", "all"] as const;
type Filter = (typeof FILTERS)[number];
type Shown = "held" | "expired" | "used" | "released";

/** The tone of each state word: held is live, used is done, expired
 * needs a look, released is closed. */
const TONE: Record<Shown, KitTone> = { held: "accent", used: "positive",
  expired: "attention", released: "neutral" };

/** A hold as it is today: expired is derived, never stored. */
const shownOf = (r: Reservation, today: string): Shown =>
  r.status !== "held" ? r.status : isLive(r, today) ? "held" : "expired";

const placeText = (st: Stock, p: Place | undefined): string =>
  p === undefined ? "" : `${p.code} ${st.lang === "ar" && p.nameAr !== ""
    ? p.nameAr : p.name}`;

/** The pieces of a row that both the list and the detail show. */
function Facts(p: { st: Stock; r: Reservation }) {
  const { st, r } = p;
  const { say, w } = st;
  const item = itemOf(w, r.itemId);
  const state = shownOf(r, st.today);
  return (
    <div className={o.rowMain}>
      <strong>{item === undefined ? r.itemId
        : `${item.code} ${st.nameOf(item)}`}</strong>
      <span>{say("res.line", { n: st.num(r.qty), place:
        placeText(st, placeOf(w, r.locId)), unit: item === undefined ? ""
          : st.unitOf(item.unit) })}</span>
      <span>{say("res.for", { ref: dataText(st.lang, r.ref) })}</span>
      <span className={s.muted}>{r.until === "" ? say("res.noExpiry")
        : say("res.until", { day: st.day(r.until) })}</span>
      <span>
        <StatusChip tone={TONE[state]}>
          {say(`res.s.${state}` as WordKey)}</StatusChip></span>
    </div>
  );
}

function ReleaseButton(p: { st: Stock; r: Reservation }) {
  const { st, r } = p;
  const toast = useToast();
  const a: ResAction = { type: "stk-res-release", id: r.id,
    date: st.today, by: st.me, on: st.today };
  return (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      aria-label={st.say("res.releaseLabel", { id: r.id.toUpperCase() })}
      disabled={!planRes(st.state.stock, a).ok}
      onClick={() => { st.act(a); toast.show(st.say("res.released")); }}>
      {st.say("res.release")}</button>
  );
}

/** `#/stock/reservations`: every hold, with who may use it. */
function ResList(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const [f, setF] = useState<Filter>("held");
  const rows = w.res.filter((r) => f === "all" ||
    shownOf(r, st.today) === f);
  const sums = w.items.map((item) => ({ item, held:
    reservedQty(w, item.id, st.today), onHand: positionOf(w, item.id,
    st.today).qty })).filter((x) => x.held > 0);
  return (
    <Page title={say("res.title")}>
      <Tabs at="reservations" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("res.intro")}</p>
      <Card variant="flat" informational>
        <p className={o.noteText}>{say("res.rule")}</p>
      </Card>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("stock", "reservations", "new")}>
          {say("res.new")}</a></div>}
      <Card container>
        <div className={o.stack}>
          <SectionHeader level={2} title={say("res.sumTitle")} />
          {sums.length === 0 && <Empty compact title={say("res.sumNone")} />}
          <ul className={o.list}>
            {sums.map((x) => (
              <Card as="li" container key={x.item.id} variant="flat" pad="sm">
                <div className={o.rowMain}>
                  <a href={hrefOf("stock", "items", x.item.id)}>
                    <strong>{x.item.code}</strong> {st.nameOf(x.item)}</a>
                  <span className={s.muted}>{say("res.sumLine", {
                    n: st.num(x.held), free: st.num(Math.max(0, x.onHand -
                      x.held)), onHand: st.num(x.onHand),
                    unit: st.unitOf(x.item.unit) })}</span>
                </div>
              </Card>))}
          </ul>
        </div>
      </Card>
      <div className={b.seg} role="group" aria-label={say("res.filter")}>
        {FILTERS.map((k) => (
          <button key={k} type="button" aria-pressed={f === k}
            className={b.segItem}
            onClick={() => setF(k)}>{say(`res.f.${k}` as WordKey)}
          </button>))}
      </div>
      {rows.length === 0 && <Empty compact title={say("res.none")} />}
      <ul className={o.list}>
        {rows.map((r) => {
          const live = isLive(r, st.today);
          return (
            <LinkItem key={r.id} className={o.rowItem}
              href={hrefOf("stock", "reservations", r.id)}>
              <Card container pad="sm">
                <div className={o.rowBody}>
                  <Facts st={st} r={r} />
                  {st.canWork && live && <div className={o.rowActions}>
                    <a className={`${b.btn} ${b.primary}`}
                      aria-label={say("res.useLabel", { id:
                        r.id.toUpperCase() })}
                      href={hrefOf("stock", "movements", "new", r.itemId,
                        "out", r.id)}>{say("res.use")}</a>
                    <ReleaseButton st={st} r={r} />
                  </div>}
                </div>
              </Card>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}

/** `#/stock/reservations/new[/<item>]`: hold units at a place. */
function ResForm(p: { st: Stock; itemId?: string }) {
  const { st } = p;
  const { say, w } = st;
  const toast = useToast();
  const [f, setF] = useState({ itemId: p.itemId ?? w.items[0]?.id ?? "",
    locId: DEFAULT_LOC, qty: "", ref: "", until: "" });
  const item = itemOf(w, f.itemId);
  const unit = item === undefined ? "" : st.unitOf(item.unit);
  const onHand = positionOf(w, f.itemId, "9999-12-31", f.locId).qty;
  const free = freeAt(st.state.stock, f.itemId, f.locId, st.today);
  const act: ResAction = { type: "stk-res-add", itemId: f.itemId,
    locId: f.locId, qty: tryQty(f.qty) ?? 0, ref: f.ref, until: f.until,
    date: st.today, by: st.me, on: st.today };
  const plan = planRes(st.state.stock, act);
  const touched = f.qty !== "" || f.ref !== "" || f.until !== "";
  const set = (patch: Partial<typeof f>): void => setF({ ...f, ...patch });
  return (
    <Page title={say("res.f.title")}>
      <Tabs at="reservations" say={say} />
      <Method say={say} />
      {crumb(st, "res.back", ["reservations"])}
      <Card container>
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          if (!plan.ok) return;
          st.act(act);
          toast.show(say("res.reserved"));
          navigate("stock", "reservations"); }}>
          <label className={s.field}>{say("res.f.item")}
            <select value={f.itemId} onChange={(e) =>
              set({ itemId: e.target.value })}>
              {w.items.map((i) => <option key={i.id} value={i.id}>
                {i.code} {st.nameOf(i)}</option>)}
            </select></label>
          <label className={s.field}>{say("res.f.place")}
            <select value={f.locId} onChange={(e) =>
              set({ locId: e.target.value })}>
              {w.places.map((x) => <option key={x.id} value={x.id}>
                {placeText(st, x)}</option>)}
            </select></label>
          <Card variant="tinted" informational tone="neutral" pad="sm">
            <p className={o.noteText}>{say("res.f.free", { free:
              st.num(free), unit, onHand: st.num(onHand), held: st.num(
                reservedQty(w, f.itemId, st.today, f.locId)) })}</p>
          </Card>
          <label className={s.field}>{say("res.f.qty")}
            <input value={f.qty} inputMode="numeric" dir="ltr"
              onChange={(e) => set({ qty: e.target.value })} /></label>
          <label className={s.field}>{say("res.f.ref")}
            <input value={f.ref} onChange={(e) =>
              set({ ref: e.target.value })} /></label>
          <label className={s.field}>{say("res.f.until")}
            <input type="date" value={f.until} min={st.today} dir="ltr"
              onChange={(e) => set({ until: e.target.value })} /></label>
          <p className={s.muted}>{say("res.f.untilHint")}</p>
          <WhyLine why={touched && !plan.ok ? plan.why : null} say={say} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!plan.ok}>{say("res.f.save")}</button>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("stock", "reservations")}>{say("cancel")}</a>
          </div>
        </form>
      </Card>
    </Page>
  );
}

/** `#/stock/reservations/<id>`: one hold, its history and its working. */
function ResDetail(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w } = st;
  const r = w.res.find((x) => x.id === p.id);
  const item = r === undefined ? undefined : itemOf(w, r.itemId);
  if (r === undefined || item === undefined) {
    return <Page title={say("res.title")}>
      <Tabs at="reservations" say={say} />
      {crumb(st, "res.back", ["reservations"])}
      <p className={s.error} role="alert">{say("res.d.gone")}</p>
    </Page>;
  }
  const place = placeText(st, placeOf(w, r.locId));
  const live = w.res.filter((x) => x.itemId === r.itemId &&
    x.locId === r.locId && isLive(x, st.today));
  const held = live.reduce((n, x) => n + x.qty, 0);
  const onHand = positionOf(w, r.itemId, "9999-12-31", r.locId).qty;
  const state = shownOf(r, st.today);
  const used = w.moves.find((m) => m.res === r.id);
  const named = { ...item, name: st.nameOf(item) };
  return (
    <Page title={say("res.d.title", { id: r.id.toUpperCase() })}>
      <Tabs at="reservations" say={say} />
      <Method say={say} />
      {crumb(st, "res.back", ["reservations"])}
      <Card informational>
        <Facts st={st} r={r} />
      </Card>
      <Card variant="tinted" informational tone="neutral" pad="sm">
        <p className={o.noteText}>{say("res.d.what", { n: st.num(r.qty),
          unit: st.unitOf(item.unit), item: `${item.code} ${st.nameOf(item)}`,
          place })}</p>
      </Card>
      <div className={o.figs}>
        <StatTile label={say("res.d.heldNow")} value={
          <Explainable explanation={heldExplanation(say, named, place,
            live)}>{st.num(held)}</Explainable>} />
        <StatTile label={say("res.d.freeNow")} value={
          <Explainable explanation={freeExplanation(say, named, place,
            onHand, live)}>{st.num(onHand - held)}
          </Explainable>} />
      </div>
      <Card container>
        <div className={o.stack}>
          <SectionHeader level={2} title={say("res.d.history")} />
          <ul className={s.checks}>
            <li>{say("res.d.made", { day: st.day(r.date), who:
              st.who(r.by) })}
            </li>
            {r.status === "used" && <li>{say("res.d.used",
              { day: st.day(r.closed) })}</li>}
            {r.status === "released" && <li>{say("res.d.released",
              { day: st.day(r.closed) })}</li>}
            {state === "expired" && <li>{say("res.d.expired",
              { day: st.day(r.until) })}</li>}
          </ul>
          {used !== undefined && <p><a className={s.link} href={hrefOf(
            "stock", "items", r.itemId)}>{say("res.d.usedIn")}</a></p>}
        </div>
      </Card>
      {st.canWork && state === "held" && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`} href={hrefOf("stock",
          "movements", "new", r.itemId, "out", r.id)}>{say("res.use")}</a>
        <ReleaseButton st={st} r={r} />
      </div>}
    </Page>
  );
}

/** The reservations pages, routed by what follows the section word. */
export function ReservationsPage(p: { st: Stock; rest: string[] }) {
  const [a, b2] = p.rest;
  if (a === "new") return <ResForm st={p.st}
    {...(b2 === undefined ? {} : { itemId: b2 })} />;
  if (a !== undefined) return <ResDetail st={p.st} id={a} />;
  return <ResList st={p.st} />;
}
