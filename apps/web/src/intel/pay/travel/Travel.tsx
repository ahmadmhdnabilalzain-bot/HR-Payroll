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
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct } from "../access";
import { Basis, Btn, Chip, Guard, Section, useDay } from "../parts";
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
  const { viewer, log, settings } = ip;
  const own = viewer.role === "employee";
  const rates: PerDiemRate[] = useMemo(() => [...SEED_RATES,
    ...ofKind(log, "rate").map((e) => ({ destination: e.destination,
      perDay: e.perDay, source: e.source, enteredBy: e.by,
      enteredOn: e.on }))], [log]);
  const trips = BUSINESS_TRIPS.filter((t) => !own ||
    t.employeeId === viewer.me);
  const settled = ofKind(log, "travel-settle");
  const rows = trips.map((t) => settleTrip(t, rates,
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
      <PageHead id="ip-tr" title="Business travel"
        state={needRate > 0
          ? { word: `${String(needRate)} need a rate`, tone: "warning" }
          : toSettle > 0 ? { word: `${String(toSettle)} to settle` }
            : { word: "All settled", tone: "success" }}
        lede="Per-diem from the company's own rate table for signed-off trips,
          the days marked as business travel and an expense draft."
        actions={<DownloadDoc filename="business-travel"
          doc={() => travelDoc(rows, ip.name)} />} />
      <Basis>{NOT_MODELLED} The trips are seeded for the demo; in the
        product they come from signed-off travel requests.</Basis>
      <ul className={s.cards}>
        {rows.map((r) => {
          const done = settled.find((e) => e.requestId === r.request.id);
          return (
            <li key={r.request.id} className={s.card}>
              <div className={s.cardHead}>
                <h2 className={s.cardTitle}>{r.request.destination}: {
                  ip.name(r.request.employeeId)}</h2>
                <Chip>{done !== undefined ? "Settled into a draft"
                  : r.blocked !== null ? "Needs a rate" : "Ready to settle"}
                </Chip>
              </div>
              <p className={s.muted}>{r.request.purpose}. {day(
                r.request.from)} to {day(r.request.to)}, signed off on {day(
                r.request.approvedOn)} by {ip.name(r.request.approvedBy)}.</p>
              {r.rate === null ? <Empty compact kicker="Needs a rate"
                title="No per-diem rate is entered" why={r.blocked ?? ""} />
              : (
                <p>{r.days} day(s) at <Money value={r.rate.perDay}
                  size="sm" /> a day = <strong><Money value={r.total!}
                  size="sm" /></strong>. Rate source: {r.rate.source}.</p>)}
              <p className={s.muted}>Attendance shows "Business travel" on:
                {" "}{r.travelDays.map(day).join(", ")}.</p>
              {done !== undefined && r.draft !== null ? (
                <p className={s.note}>Expense draft: {r.draft.title}, total
                  {" "}<Money value={r.draft.total} size="sm" />. A draft
                  only: it goes through the expense chain's own sign-off.
                </p>) : null}
              <div className={s.actions}>
                {done === undefined ? <Btn kind="primary"
                  label="Settle into an expense draft"
                  disabled={!act || r.blocked !== null} onClick={() =>
                    ip.step({ kind: "travel-settle", requestId:
                      r.request.id }, "Draft made. Nothing is booked")} />
                  : act ? <Btn label="Undo" onClick={() =>
                    ip.undo(done.seq)} /> : null}
              </div>
            </li>);
        })}
      </ul>
      {own ? null : <Rates rates={rates} act={act} />}
    </section>
  );
}

function Rates(p: { rates: PerDiemRate[]; act: boolean }) {
  const ip = useIp();
  const day = useDay();
  const [dest, setDest] = useState("");
  const [aed, setAed] = useState("");
  const [src, setSrc] = useState("");
  const parsed = /^\d+(\.\d{1,2})?$/.test(aed.trim())
    ? typedFils(aed.trim()) : null;
  const mine = ofKind(ip.log, "rate");
  return (
    <Section id="ip-tr-rates" title="Per-diem rates"
      lede="The company's own table. A rate without a source cannot be
        saved, and the product holds no rates of its own.">
      <ul className={s.list}>
        {p.rates.map((r, i) => {
          const logged = mine.find((e) => e.destination === r.destination &&
            e.perDay === r.perDay && e.by === r.enteredBy &&
            e.source === r.source);
          return (
            <li key={`${r.destination}${String(i)}`} className={s.item}>
              <span>{r.destination}: <Money value={r.perDay} size="sm" /> a
                day. Source: {r.source}{r.source === SAMPLE_SOURCE
                  ? "" : ""}. Entered {day(r.enteredOn)}.</span>
              {logged !== undefined && p.act ? <Btn label="Undo"
                onClick={() => ip.undo(logged.seq)} /> : null}
            </li>);
        })}
      </ul>
      {p.act ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-r-dest">Destination
          </label>
            <input id="ip-r-dest" className={s.input} value={dest}
              onChange={(e) => setDest(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-r-aed">Rate a day
            (AED)</label>
            <input id="ip-r-aed" className={s.input} inputMode="decimal"
              value={aed} onChange={(e) => setAed(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-r-src">Source (the
            policy and its date)</label>
            <input id="ip-r-src" className={s.input} value={src}
              onChange={(e) => setSrc(e.target.value)} /></div>
          <Btn kind="primary" label="Save the rate" disabled={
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

function travelDoc(rows: readonly Settlement[],
  name: (id: string) => string): PdfDoc {
  return { kind: "report", landscape: true, title: "Business travel",
    sections: [{ table: { columns: ["Traveller", "Destination", "From",
      "To", "Days", "Per diem"], rows: rows.map((r) => [
      name(r.request.employeeId), r.request.destination, r.request.from,
      r.request.to, r.days, r.total === null ? "Needs a rate"
        : { fils: r.total }]) } },
    { heading: "Basis", paragraphs: [NOT_MODELLED] }] };
}
