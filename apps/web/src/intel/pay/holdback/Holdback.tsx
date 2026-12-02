import { HOLDBACK_LEGAL, type HoldBackView, type LineStatus }
  from "../data";
import { fils, type Fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { T } from "../../../i18n/t";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { PageHead } from "../../../ui/templates";
import { canAct, canSign } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, Note, useDay }
  from "../parts";
import {
  Avatar, Card, type KitTone, SectionHeader, StatusChip,
} from "../../../ui/kit";
import {
  BadgeCheck, Banknote, CircleDashed, Clock,
} from "../../../ui/kit/icons";
import { Figures } from "../Blocks";
import k from "../blocks.module.css";
import { ofKind, useIp } from "../store";
import { buildHold, STATE_WORD } from "./model";
import s from "../ip.module.css";

/**
 * `#/intel-pay/holdback`: commission held until the client pays. HR
 * records a client payment (by hand in the demo; a connector in the
 * product), the General manager signs the release, a cancelled sale
 * gives back at the plan rate. An employee sees only their own lines.
 * The statements' own figures are never changed by anything here.
 */
export function Holdback() {
  return <Guard page="holdback"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { t } = useLocale();
  const { c, settings, log, viewer } = ip;
  const day = useDay();
  const hold = useMemo(() => buildHold(c, settings, log),
    [c, settings, log]);
  const own = viewer.role === "employee";
  const views = own ? hold.views.filter((v) => v.employeeId === viewer.me)
    : hold.views;
  const rule = settings.holdBack;
  const ruleSeq = [...ofKind(log, "setting")].reverse()
    .find((e) => e.change.key === "holdBack")?.seq;
  const tot = hold.totals;
  return (
    <section className={s.page} aria-labelledby="ip-hb">
      <PageHead id="ip-hb" title={t("swIntelPay.pageHoldback")}
        state={rule === null ? { word: t("swIntelPay.holdRuleOffShort") }
          : tot.ready > 0n ? { word: t("swIntelPay.holdReady"),
            tone: "warning" } : { word: t("swW2E.holdRuleOn") }}
        lede={t("swIntelPay.holdLede")}
        actions={<DownloadDoc filename="commission-hold-back"
          doc={() => holdDoc(t, views, hold.names, rule?.bps ?? 0)} />} />
      {rule === null ? (
        <Note controls>{t("swIntelPay.holdRuleOff")}
          {" "}<a href={ipHref("settings")}>
            {t("swIntelPay.holdSetInSettings")}</a>.</Note>
      ) : (
        <Note controls>
          <p>{t("swIntelPay.holdRuleOn", { pct: rule.bps / 100,
            clause: rule.clause, date: day(rule.acceptedOn) })}</p>
          {ruleSeq !== undefined && canAct(viewer) &&
            viewer.role !== "employee" ? (
              <Btn label={t("swIntelPay.holdTakeBack")}
                onClick={() => ip.undo(ruleSeq)} />) : null}
        </Note>)}
      <Figures items={[
        { icon: Clock, label: t("swIntelPay.holdHeldUntil"),
          value: <Money value={own ? views[0]?.held ?? ZERO : tot.held}
            size="lg" /> },
        { icon: CircleDashed, label: t("swIntelPay.holdReady"),
          value: <Money value={own ? readyOf(views[0]) : tot.ready}
            size="lg" /> },
        { icon: BadgeCheck, label: t("swIntelPay.holdReleased"),
          value: <Money
            value={own ? views[0]?.released ?? ZERO : tot.released}
            size="lg" /> },
        { icon: Banknote, label: t("swIntelPay.holdPayableNow"),
          value: <Money
            value={own ? views[0]?.payableNow ?? ZERO : tot.payableNow}
          size="lg" /> }]} />
      <Basis>{HOLDBACK_LEGAL}</Basis>
      {views.length === 0 ? (
        <p className={s.muted}>{t("swIntelPay.holdNotOnPlan")}</p>)
        : null}
      <ul className={k.cardList}>
        {views.map((v) => <PersonCard key={v.employeeId} v={v}
          name={hold.names.get(v.employeeId) ?? v.employeeId}
          active={rule !== null} />)}
      </ul>
    </section>
  );
}

const ZERO: Fils = fils(0n);

/** The tone of each line state: the word says it, the tone helps. */
const STATE_TONE: Record<string, KitTone | undefined> = {
  held: "neutral", ready: "attention", released: "positive",
  cancelled: "critical" };

function readyOf(v: HoldBackView | undefined): Fils {
  return fils(v?.lines.filter((l) => l.state === "ready")
    .reduce((n, l) => n + l.heldShare, 0n) ?? 0n);
}

function PersonCard(p: { v: HoldBackView; name: string; active: boolean }) {
  const { v } = p;
  const { t } = useLocale();
  return (
    <Card variant="flat" as="li" pad="md" container>
      <SectionHeader level={2} title={(
        <span className={s.name}>
          <Avatar id={v.employeeId} name={p.name} size={32} />{p.name}
        </span>)} action={(
        <span className={s.row}>
          <Chip>{t("swIntelPay.holdCommissionToPay")} <Money
            value={v.payable} size="sm" /></Chip>
          <Chip>{t("swIntelPay.holdHeld")} <Money value={v.held}
            size="sm" /></Chip>
          <Chip>{t("swIntelPay.holdPayableNow")} <Money
            value={v.payableNow} size="sm" /></Chip>
        </span>)} />
      <div className={k.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelPay.holdSalesLinesOf", { name: p.name })}</caption>
          <thead><tr><th scope="col">{t("swIntelPay.holdColClient")}</th>
            <th scope="col">{t("swIntelPay.holdColInvoice")}</th>
            <th scope="col" className={s.num}>
              {t("swIntelPay.holdColSale")}</th>
            <th scope="col">{t("swIntelPay.holdColState")}</th>
            <th scope="col">{t("swIntelPay.holdColNext")}</th></tr>
          </thead>
          <tbody>
            {v.lines.map((l) => <LineRow key={l.line.id} l={l}
              name={p.name} active={p.active} />)}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function LineRow(p: { l: LineStatus; name: string; active: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  const day = useDay();
  const { l } = p;
  const [on, setOn] = useState(ip.today);
  const mine = ip.log.filter((e) => (e.kind === "hb-paid" ||
    e.kind === "hb-release" || e.kind === "hb-cancel") &&
    e.lineId === l.line.id);
  const last = mine.at(-1);
  const hr = ip.viewer.role === "hr";
  const own = ip.viewer.role === "employee";
  const lid = l.line.id;
  return (
    <tr>
      <td>{l.line.client}</td>
      <td>{l.line.invoice}<div className={s.muted}>
        {t("swIntelPay.holdDue", { date: day(l.line.dueOn) })}</div></td>
      <td className={s.num}><Money value={l.line.amount} size="sm" /></td>
      <td>{!p.active ? t("swIntelPay.holdNotHeld") : (
        <StatusChip tone={STATE_TONE[l.state] ?? "neutral"} quiet>
          {STATE_WORD[l.state] ?? l.state}</StatusChip>)}
        {l.paidOn === null ? null : (
          <div className={s.muted}>
            {t("swIntelPay.holdClientPaid", { date: day(l.paidOn) })}</div>)}
        {l.state === "cancelled" ? (
          <div className={s.muted}>{t("swIntelPay.holdClawback")} <Money
            value={l.clawback} size="sm" />: <Money value={l.fromHeld}
            size="sm" /> {t("swIntelPay.holdFromHeld")} <Money
            value={l.carried} size="sm" /> {t("swIntelPay.holdCarried")}
          </div>) : null}</td>
      <td>
        {own || !p.active ? <span className={s.muted}>
          {p.active ? "" : t("swIntelPay.holdRuleOffShort")}</span> : (
          <span className={s.actions}>
            {l.state === "held" && hr ? (<>
              <input aria-label={t("swIntelPay.holdDatePaid",
                  { invoice: l.line.invoice })}
                className={s.input} type="date" value={on}
                max={ip.today} onChange={(e) => setOn(e.target.value)} />
              <Btn kind="primary" label={t("swIntelPay.holdRecordPaid")}
                disabled={on === "" || on > ip.today} onClick={() =>
                  ip.step({ kind: "hb-paid", lineId: lid, paidOn: on },
                    "Client payment recorded")} /></>) : null}
            {l.state === "ready" ? (
              canSign(ip.viewer) ? (
                <Btn kind="primary" label={t("swIntelPay.holdSignOff")}
                  onClick={() =>
                  ip.step({ kind: "hb-release", lineId: lid },
                    "Release signed off")} />
              ) : <span className={s.muted}>
                {t("swIntelPay.holdWaiting")}</span>) : null}
            {(l.state === "held" || l.state === "ready") && hr ? (
              <Btn label={t("swIntelPay.holdRecordCancel")}
                onClick={() => ip.step({
                kind: "hb-cancel", lineId: lid, cancelledOn: ip.today },
              "Cancelled sale recorded")} />) : null}
            {last !== undefined && canAct(ip.viewer) &&
              (hr || last.kind === "hb-release") ? (
                <Btn label={t("swIntelPay.undo")}
                  onClick={() => ip.undo(last.seq)} />)
              : null}
          </span>)}
      </td>
    </tr>
  );
}

function holdDoc(t: T, views: readonly HoldBackView[],
  names: ReadonlyMap<string, string>, bps: number): PdfDoc {
  return { kind: "report", landscape: true,
    title: t("swIntelPay.pageHoldback"),
    subtitle: bps === 0 ? t("swIntelPay.holdNoRule")
      : t("swIntelPay.holdPdfSubtitle", { pct: bps / 100 }),
    sections: [{ table: { columns: [t("swIntelPay.holdColPerson"),
      t("swIntelPay.holdColClient"), t("swIntelPay.holdColInvoice"),
      t("swIntelPay.holdColSale"), t("swIntelPay.holdColState"),
      t("swIntelPay.holdColShare")],
      rows: views.flatMap((v) => v.lines.map((l) => [
      names.get(v.employeeId) ?? v.employeeId, l.line.client,
      l.line.invoice, { fils: l.line.amount },
      STATE_WORD[l.state] ?? l.state, { fils: l.heldShare }])) } },
    { heading: t("swIntelPay.basis"), paragraphs: [HOLDBACK_LEGAL] }] };
}
