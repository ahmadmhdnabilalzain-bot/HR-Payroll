import { useMemo, useState } from "react";
import { buildItemsData, type ItemsData } from "../demo/data/items";
import { useDemo } from "../demo/state";
import { formatDayMonth } from "../i18n/format";
import { usePhone } from "../home/usePhone";
import { Avatar } from "../ui/Avatar";
import { useMaskText } from "../ui/mask";
import { PageFoot, PageHead, StatusPill } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import type { ViewProps } from "../views";
import { ItemFix } from "./ItemFix";
import { ItemHistory } from "./ItemHistory";
import { ItemSteps } from "./ItemSteps";
import { itemOf } from "./link";
import { itemView, mayView, TYPE_LABEL, type ItemCtx, type ItemView,
  type Party } from "./model";
import s from "./item.module.css";

let items: ItemsData | null = null;

/** The package side of the page, built on the first item opened. */
function useItems(): ItemsData {
  return (items ??= buildItemsData());
}

/**
 * The shared item page (`#/item/<type>/<id>`): what it is, why it
 * happened, how to fix it (the action in place), who owns it and who
 * is told, the next steps that make work in the app instead of a
 * call, and the History beside it (under a segment on a phone). A view
 * only: opening it changes no count.
 */
export function ItemPage({ rest }: ViewProps) {
  const { source, data, state } = useDemo();
  const its = useItems();
  const ref = itemOf(rest);
  const ctx: ItemCtx = useMemo(() => ({ d: data, base: source.at({}),
    s: state, items: its }), [data, source, state, its]);
  const v = ref === null ? null : itemView(ref.type, ref.id, ctx);
  if (ref === null || v === null) {
    return <Missing what={ref === null ? "item" : TYPE_LABEL[ref.type]} />;
  }
  if (!mayView(v, state.role, ctx, ref)) {
    return <Missing what="item" hidden />;
  }
  return <ItemBody v={v} ctx={ctx} />;
}

function Missing(p: { what: string; hidden?: boolean }) {
  return (
    <div className={t.page}>
      <PageHead title={p.hidden === true ? "Not shown for your role"
        : `This ${p.what.toLowerCase()} is not in the data`}
      back={{ label: "Home", href: "#/home" }}
      lede={p.hidden === true ? "It belongs to another department. The " +
        "people who own it can see it and act on it." : "It may have " +
        "been settled and taken out. Home lists what is open now."} />
      <PageFoot />
    </div>
  );
}

function ItemBody(p: { v: ItemView; ctx: ItemCtx }) {
  const { v, ctx } = p;
  const phone = usePhone();
  const mask = useMaskText();
  const [tab, setTab] = useState<"summary" | "history">("summary");
  const person = v.personId === null ? null
    : ctx.d.people.person(v.personId);
  const history = <ItemHistory v={v} ctx={ctx} />;
  return (
    <div className={`${t.page} ${s.page}`} data-item-page={v.type}>
      <PageHead title={v.title} lede={mask(v.summary)}
        crumbs={[{ label: "Home", href: "#/home" }]}
        badge={<StatusPill tone={v.status.tone} pill>
          {v.status.word}</StatusPill>}
        meta={<Facts v={v} name={person?.name.en ?? null}
          grade={person?.grade ?? null} />} />
      {phone && (
        <div className={t.segments} role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === "summary"}
            onClick={() => setTab("summary")}>Summary</button>
          <button type="button" aria-pressed={tab === "history"}
            onClick={() => setTab("history")}>History</button>
        </div>
      )}
      <div className={s.cols}>
        {(!phone || tab === "summary") && (
          <div className={s.main}>
            <section className={s.block} aria-labelledby="item-why">
              <h2 id="item-why" className={s.h}>Why this happened</h2>
              <p className={s.text}>{mask(v.why)}</p>
            </section>
            <ItemFix v={v} ctx={ctx} />
            <section className={s.block} aria-labelledby="item-who">
              <h2 id="item-who" className={s.h}>Owner and informed</h2>
              <dl className={s.who}>
                <dt>Owner</dt>
                <dd>{v.owner.map((o) => (
                  <PartyChip key={`${o.role}-${o.personId}`} p={o}
                    ctx={ctx} />))}</dd>
                <dt>Informed</dt>
                <dd>{v.informed.length === 0
                  ? <span className={s.muted}>No one else</span>
                  : v.informed.map((o) => (
                    <PartyChip key={`${o.role}-${o.personId}`} p={o}
                      ctx={ctx} />))}</dd>
              </dl>
              <p className={s.muted}>{ctx.items.duty(v.kind).why}</p>
            </section>
            <ItemSteps v={v} ctx={ctx} />
          </div>
        )}
        {(!phone || tab === "history") && (
          <aside className={s.side} aria-label="History">{history}</aside>
        )}
      </div>
      <PageFoot />
    </div>
  );
}

function Facts(p: { v: ItemView; name: string | null;
  grade: number | null }) {
  const { v } = p;
  return (
    <ul className={s.facts} aria-label="About this item">
      <li>{v.typeLabel}</li>
      {v.severity !== null && v.severity.word !== v.status.word && (
        <li><StatusPill tone={v.severity.tone}>{v.severity.word}
        </StatusPill></li>
      )}
      {v.since !== null && (
        <li>{`Since ${formatDayMonth(v.since.slice(0, 10), "en")}`}
          {v.days !== null && v.days > 0 ? ` (${v.days} ${v.days === 1
            ? "day" : "days"})` : ""}</li>
      )}
      {p.name !== null && v.personId !== null && (
        <li className={s.person}>
          <Avatar id={v.personId} name={p.name} size="xs" />
          <a href={`#/people/${v.personId}`}>{p.name}</a>
          {p.grade !== null && <span className={s.chip}>
            {`Grade ${p.grade}`}</span>}
        </li>
      )}
    </ul>
  );
}

function PartyChip(p: { p: Party; ctx: ItemCtx }) {
  const name = p.p.personId === null ? null
    : p.ctx.d.employee(p.p.personId).name.en;
  return (
    <span className={s.party}>
      {name !== null && p.p.personId !== null &&
        <Avatar id={p.p.personId} name={name} size="xs" />}
      <span>{name === null ? p.p.roleText
        : `${name}, ${p.p.roleText}`}</span>
    </span>
  );
}
