import {
  BUSINESS_TRIPS,
  NOT_MODELLED,
  SAMPLE_SOURCE,
  SEED_RATES,
  settleTrip,
  type PerDiemRate,
  type Settlement,
} from "../data";
import { typedFils } from "../money";
import { useMemo, useState } from "react";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { T } from "../../../i18n/t";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Card, SectionHeader, StatusChip } from "../../../ui/kit";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct } from "../access";
import { Basis, Btn, Guard, Note, Section, useDay } from "../parts";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/travel`: from an approved business trip and the company's
 * own per-diem rate table, the per-diem, the days marked "Business
 * travel" and an expense draft. The product holds no rates of its own;
 * a rate needs its source. VAT and tax treatment is NOT modelled. The
 * draft is a proposal: it books nothing.
 */
export function Travel() {
  return <Guard page="travel"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const day = useDay();
  const { t } = useLocale();
  const { viewer, log, settings } = ip;
  const own = viewer.role === "employee";
  const rates: PerDiemRate[] = useMemo(() => [...SEED_RATES,
    ...ofKind(log, "rate").map((e) => ({ destination: e.destination,
      perDay: e.perDay, source: e.source, enteredBy: e.by,
      enteredOn: e.on }))], [log]);
  const trips = BUSINESS_TRIPS.filter((b) => !own ||
    b.employeeId === viewer.me);
  const settled = ofKind(log, "travel-settle");
  const rows = trips.map((b) => settleTrip(b, rates,
    settings.perDiemDayCount));
  const act = canAct(viewer) && (viewer.role === "hr" ||
    viewer.role === "gm");
  const isDone = (id: string): boolean =>
    settled.some((e) => e.requestId === id);
  const needRate = rows.filter((r) => r.blocked !== null &&
    !isDone(r.request.id)).length;
  const toSettle = rows.filter((r) => !isDone(r.request.id)).length;
  return (
    <section className={s.page} aria-labelledby="ip-tr">
      <PageHead id="ip-tr" title={t("swIntelPay.pageTravel")}
        state={needRate > 0
          ? { word: t("swW2E.trNeedRate", { n: String(needRate) }),
            tone: "warning" }
          : toSettle > 0 ? { word: t("swW2E.trToSettle",
            { n: String(toSettle) }) }
            : { word: t("swW2E.trAllSettled"), tone: "success" }}
        lede={t("swIntelPay.travelLede")}
        actions={<DownloadDoc filename="business-travel"
          doc={() => travelDoc(t, rows, ip.name)} />} />
      <Basis>{NOT_MODELLED} {t("swIntelPay.travelSeeded")}</Basis>
      <ul className={s.cards}>
        {rows.map((r) => {
          const done = settled.find((e) => e.requestId === r.request.id);
          return (
            <Card as="li" variant="flat" key={r.request.id} pad="md"
              container>
              <SectionHeader level={2} title={(<>{r.request.destination}:{" "}
                {ip.name(r.request.employeeId)}</>)} action={(
                <StatusChip quiet tone={done !== undefined ? "positive"
                  : r.blocked !== null ? "attention" : "info"}>
                  {done !== undefined ? t("swIntelPay.travelSettled")
                    : r.blocked !== null ? t("swIntelPay.travelNeedsRate")
                      : t("swIntelPay.travelReady")}</StatusChip>)} />
              <div className={s.stack}>
              <p className={s.muted}>{t("swIntelPay.travelTripLine", {
                purpose: r.request.purpose, from: day(r.request.from),
                to: day(r.request.to), on: day(r.request.approvedOn),
                by: ip.name(r.request.approvedBy) })}</p>
              {r.rate === null ? <Empty compact
                kicker={t("swIntelPay.travelNeedsRate")}
                title={t("swW2E.trNoRate")} why={r.blocked ?? ""} />
              : (
                <p>{r.days} {t("swIntelPay.travelDaysAt")} <Money
                  value={r.rate.perDay} size="sm" /> {t(
                  "swIntelPay.travelADayEq")} <strong><Money
                  value={r.total!} size="sm" /></strong>. {t(
                  "swIntelPay.travelRateSource", { source: r.rate.source })}
                </p>)}
              <p className={s.muted}>{t("swIntelPay.travelAttendance")}
                {" "}{r.travelDays.map(day).join(", ")}.</p>
              {done !== undefined && r.draft !== null ? (
                <Note>{t("swIntelPay.travelExpenseDraft",
                  { title: r.draft.title })}
                  {" "}<Money value={r.draft.total} size="sm" />. {t(
                  "swIntelPay.travelDraftOnly")}</Note>) : null}
              <div className={s.actions}>
                {done === undefined ? <Btn kind="primary"
                  label={t("swIntelPay.travelSettle")}
                  disabled={!act || r.blocked !== null} onClick={() =>
                    ip.step({ kind: "travel-settle", requestId:
                      r.request.id }, "Draft made. Nothing is booked")} />
                  : act ? <Btn label={t("swIntelPay.undo")} onClick={() =>
                    ip.undo(done.seq)} /> : null}
              </div>
              </div>
            </Card>);
        })}
      </ul>
      {own ? null : <Rates rates={rates} act={act} />}
    </section>
  );
}

function Rates(p: { rates: PerDiemRate[]; act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  const day = useDay();
  const [dest, setDest] = useState("");
  const [aed, setAed] = useState("");
  const [src, setSrc] = useState("");
  const parsed = /^\d+(\.\d{1,2})?$/.test(aed.trim())
    ? typedFils(aed.trim()) : null;
  const mine = ofKind(ip.log, "rate");
  return (
    <Section id="ip-tr-rates" title={t("swIntelPay.travelRates")}
      lede={t("swIntelPay.travelRatesLede")}>
      <ul className={s.list}>
        {p.rates.map((r, i) => {
          const logged = mine.find((e) => e.destination === r.destination &&
            e.perDay === r.perDay && e.by === r.enteredBy &&
            e.source === r.source);
          return (
            <li key={`${r.destination}${String(i)}`} className={s.item}>
              <span>{r.destination}: <Money value={r.perDay} size="sm" /> {t(
                "swIntelPay.travelRateTail", { source: r.source,
                  date: day(r.enteredOn) })}{r.source === SAMPLE_SOURCE
                  ? "" : ""}</span>
              {logged !== undefined && p.act ? <Btn label={t("swIntelPay.undo")}
                onClick={() => ip.undo(logged.seq)} /> : null}
            </li>);
        })}
      </ul>
      {p.act ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-r-dest">
            {t("swIntelPay.travelDestination")}</label>
            <input id="ip-r-dest" className={s.input} value={dest}
              onChange={(e) => setDest(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-r-aed">
            {t("swIntelPay.travelRateDay")}</label>
            <input id="ip-r-aed" className={s.input} inputMode="decimal"
              value={aed} onChange={(e) => setAed(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-r-src">
            {t("swIntelPay.travelSource")}</label>
            <input id="ip-r-src" className={s.input} value={src}
              onChange={(e) => setSrc(e.target.value)} /></div>
          <Btn kind="primary" label={t("swIntelPay.travelSaveRate")} disabled={
            dest.trim() === "" || parsed === null || src.trim() === ""}
          onClick={() => {
            if (parsed === null) return;
            ip.step({ kind: "rate", destination: dest.trim(),
              perDay: parsed, source: src.trim() }, "Rate saved");
            setDest(""); setAed(""); setSrc("");
          }} />
        </div>) : null}
    </Section>
  );
}

function travelDoc(t: T, rows: readonly Settlement[],
  name: (id: string) => string): PdfDoc {
  return { kind: "report", landscape: true,
    title: t("swIntelPay.pageTravel"),
    sections: [{ table: { columns: [t("swIntelPay.travelColTraveller"),
      t("swIntelPay.travelDestination"), t("swIntelPay.travelColFrom"),
      t("swIntelPay.travelColTo"), t("swIntelPay.travelColDays"),
      t("swIntelPay.travelColPerDiem")], rows: rows.map((r) => [
      name(r.request.employeeId), r.request.destination, r.request.from,
      r.request.to, r.days, r.total === null
        ? t("swIntelPay.travelNeedsRate") : { fils: r.total }]) } },
    { heading: t("swIntelPay.basis"), paragraphs: [NOT_MODELLED] }] };
}
