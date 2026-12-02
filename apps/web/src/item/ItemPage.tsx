import { Suspense, useEffect } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { hrHandling } from "../people/expiry/model";
import { useTimeData } from "../time/shared";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead, StatusPill } from "../ui/templates";
import { useMaskText } from "../ui/mask";
import { OpenItemDocument } from "../docs/OpenDocument";
import { FixPanel } from "./Fix";
import { History } from "./History";
import { parseItem, type ItemKind } from "./href";
import { NextSteps } from "./NextSteps";
import { ownerSpec, stakeOf } from "./owners";
import { resolveItem } from "./resolve";
import { ownerOfItem } from "./steps";
import type { ItemModel } from "./types";
import { daysBetween, jobOf, nameOf } from "./util";
import s from "./item.module.css";

/**
 * The item page (`#/item/<type>/<id>`): what it is, why it matters,
 * since when, how to fix it with the action in place, who owns it,
 * the next steps, and its history at the side (below on a phone).
 */
export function ItemPage({ rest }: { rest: string[] }) {
  const { t } = useLocale();
  const item = parseItem(rest);
  if (item === null) return <Gone why={t("swMisc.itemBadLink")} />;
  return item.type === "task" ? <WithTime type={item.type} id={item.id} />
    : <Body type={item.type} id={item.id} time={null} />;
}

/** Tasks live in the Time data, which loads on its own. */
function WithTime(p: { type: ItemKind; id: string }) {
  return <Body type={p.type} id={p.id} time={useTimeData()} />;
}

function Gone(p: { why: string }) {
  const { t } = useLocale();
  return (
    <section aria-labelledby="item-h" className={s.page}>
      <PageHead id="item-h" title={t("swMisc.itemGone")} lede={p.why}
        back={{ label: t("swMisc.itemHome"), href: hrefOf("home") }} />
      <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swMisc.itemGoHome")}</a>
    </section>
  );
}

function Body(p: { type: ItemKind; id: string;
  time: ReturnType<typeof useTimeData> | null }) {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const found = resolveItem({ d: data, s: state, time: p.time, lang },
    p.type, p.id);
  const noteId = found.status === "ok" ? found.model.noteId : undefined;
  const unread = noteId !== undefined && !state.notesRead.includes(noteId);
  useEffect(() => {
    if (noteId !== undefined && unread) {
      dispatch({ type: "notes-read", ids: [noteId] });
    }
  }, [noteId, unread, dispatch]);
  if (found.status === "missing") {
    return <Gone why={t("swMisc.itemMissing")} />;
  }
  if (found.status === "denied") {
    return <Gone why={t("swMisc.itemDenied")} />;
  }
  return <View m={found.model} />;
}

const TONE = { open: "warn", done: "done" } as const;

function View({ m }: { m: ItemModel }) {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const mask = useMaskText();
  return (
    <section aria-labelledby="item-h" className={s.page}>
      <PageHead id="item-h" title={mask(m.title)} lede={m.label}
        back={{ label: t("swMisc.itemHome"), href: hrefOf("home") }}
        badge={<StatusPill tone={TONE[m.state]}>{m.stateWord}</StatusPill>} />
      {m.via !== undefined && (
        <p className={s.via}>{t("swMisc.itemOpenedFrom",
          { via: mask(m.via) })}</p>
      )}
      <div className={s.layout}>
        <div className={s.main}>
          <Block id="what"
            title={t("swMisc.itemWhat")}><p>{mask(m.what)}</p></Block>
          <Block id="why" title={t("swMisc.itemWhy")}><p>{mask(m.why)}</p>
          </Block>
          {m.since !== null && (
            <Block id="since" title={t("swMisc.itemSince")}>
              <p>{m.since.word} {formatDate(m.since.iso, lang)}
                {sinceWords(m.since.iso, data.people.asOf, t)}.</p>
            </Block>
          )}
          <Block id="fix" title={m.fixTitle ?? t("swMisc.itemHow")}>
            {m.how.length > 0 && (
              <ol className={s.how}>
                {m.how.map((x) => <li key={x}>{mask(x)}</li>)}
              </ol>
            )}
            <FixPanel m={m} />
            {m.record !== null && (
              <p><a className={`${b.btn} ${b.secondary}`} href={m.record.href}>
                {m.record.label}</a></p>
            )}
            <OpenItemDocument type={m.type} id={m.id} />
          </Block>
          <Owner m={m} />
          <NextSteps m={m} />
        </div>
        <Suspense fallback={<p
          className={s.quiet}>{t("swMisc.itemLoadingHistory")}</p>}>
          <History m={m} />
        </Suspense>
      </div>
      <span hidden data-item-type={m.type} data-role={state.role} />
    </section>
  );
}

function sinceWords(iso: string, asOf: string, t: T): string {
  const n = daysBetween(iso, asOf);
  if (n === 0) return t("swMisc.itemSinceToday");
  return n > 0 ? t("swMisc.itemSinceAgo", { count: n })
    : t("swMisc.itemSinceIn", { count: -n });
}

function Block(p: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Card as="section" pad="md" labelledBy={`item-${p.id}`}
      className={s.block}>
      <SectionHeader level={2} id={`item-${p.id}`} title={p.title} />
      {p.children}
    </Card>
  );
}

/** The responsibility table: who acts, who is told, how long it takes. */
function Owner({ m }: { m: ItemModel }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const spec = ownerSpec(data, m.ownerKey);
  const roles = data.signing.roleText;
  const owner = ownerOfItem(data, m);
  const me = personFor(data, state.role);
  const stake = m.ownerLabel === undefined
    ? stakeOf(spec, state.role, owner, me)
    : owner !== null && owner === me ? "acts" : "other";
  const actor = m.ownerLabel ?? roles[spec.owner];
  const informed = spec.informed.map((r) => roles[r]).join(", ");
  const handling = state.role === "gm" && spec.owner === "hr"
    ? hrHandling(data, state) : null;
  return (
    <Block id="owner" title={t("swMisc.itemOwner")}>
      <p>{stake === "acts" ? t("swMisc.itemYours")
        : stake === "informed" ? t("swMisc.itemHandling",
          { role: actor })
          : t("swMisc.itemOwns", { role: actor })}
      {handling !== null && ` ${t("swMisc.itemHrHandling",
        { what: handling })}`}</p>
      <table className={s.table}>
        <caption className="visually-hidden">
          {t("swMisc.itemResponsibility")}</caption>
        <thead><tr><th scope="col">{t("swMisc.itemColRole")}</th>
          <th scope="col">{t("swMisc.itemColPart")}</th>
          <th scope="col">{t("swMisc.itemColPerson")}</th></tr></thead>
        <tbody>
          <tr><th scope="row">{actor}</th>
            <td>{t("swMisc.itemActs")}</td>
            <td>{owner === null ? "" : `${nameOf(data, owner)}, ` +
              jobOf(data, owner)}</td></tr>
          {spec.informed.map((r) => (
            <tr key={r}><th scope="row">{roles[r]}</th>
              <td>{t("swMisc.itemInformed")}</td><td /></tr>
          ))}
          {m.personId !== null && (
            <tr><th scope="row">{t("swMisc.itemConcerns")}</th>
              <td>{t("swMisc.itemThePerson")}</td>
              <td>{nameOf(data, m.personId)}</td></tr>
          )}
        </tbody>
      </table>
      {spec.slaDays !== null && (
        <p className={s.quiet}>{t("swMisc.itemExpected",
          { count: spec.slaDays })}
          {informed === "" ? "" : ` ${t("swMisc.itemTold",
            { who: informed })}`}</p>
      )}
    </Block>
  );
}
