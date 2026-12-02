import { fils, formatAed } from "@payroll/engine";
import { typedFils } from "../money";
import { useMemo, useState } from "react";
import { ACCRUAL_METHODS } from "../data";
import type { AccrualMethod } from "../../../demo/intel-pay-state";
import { useLocale } from "../../../i18n/LocaleProvider";
import { Money } from "../../../ui/Money";
import { useMaskText } from "../../../ui/mask";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import b from "../../../ui/button.module.css";
import { DeclineControl } from "../../../ui/decline/DeclineControl";
import { DeclineReason } from "../../../ui/decline/DeclineReason";
import { PageHead } from "../../../ui/templates";
import { canAct, canSign, seesPerson } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, useDay }
  from "../parts";
import { Card } from "../../../ui/kit";
import { Block, Figures } from "../Blocks";
import k from "../blocks.module.css";
import { CalendarDays, Landmark, Users, Wallet } from "../../../ui/kit/icons";
import { METHOD_WORD } from "../settings";
import { ofKind, useIp } from "../store";
import { liabilityDoc } from "./doc";
import { buildTicker, NO_METHOD } from "./model";
import s from "../ip.module.css";

/**
 * `#/intel-pay/liability`: what the company would owe each person for
 * end of service and unused leave if they left today, from the engine,
 * ticking by the day, with a forecast and a cash view. The accrual
 * METHOD is a required setting (no silent default). An earmark is a
 * proposal: it moves no money.
 */
export function Liability() {
  return <Guard page="liability"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { t } = useLocale();
  const { c, settings, log, today, viewer } = ip;
  const day = useDay();
  const view = useMemo(() => buildTicker(c, today, settings, log),
    [c, today, settings, log]);
  const persons = seesPerson(viewer);
  const method = settings.accrualMethod === null
    ? t("swW2E.liabMethodNotChosen")
    : METHOD_WORD[settings.accrualMethod];
  const d = view.day;
  const tomorrow = view.series[1];
  const tick = tomorrow === undefined ? null
    : fils(tomorrow.total - view.series[0]!.total);
  return (
    <section className={s.page} aria-labelledby="ip-liab">
      <PageHead id="ip-liab" title={t("swIntelPay.pageLiability")}
        state={settings.accrualMethod === null
          ? { word: t("swW2E.setMethodNeeded"), tone: "warning" }
          : { word: t("swW2E.liabLive") }}
        lede={t("swIntelPay.liabLede", { date: day(today) })}
        actions={<DownloadDoc filename="liability-ticker"
          doc={() => liabilityDoc(view, method, ip.name, persons)} />} />
      <MethodBox />
      <Figures items={[
        { icon: Wallet, label: t("swIntelPay.liabTotalOwed"),
          value: <Money value={d.total} size="lg" /> },
        { icon: Landmark, label: t("swIntelPay.liabEos"),
          value: <Money value={d.gratuityTotal} size="lg" /> },
        { icon: CalendarDays, label: t("swIntelPay.liabUnusedLeave"),
          value: <Money value={d.leaveTotal} size="lg" /> },
        { icon: Users, label: t("swIntelPay.liabPeople"),
          value: String(d.rows.length) }]} />
      <p className={s.row}>
        <Chip title={t("swIntelPay.liabRulePack")}>
          {t("swIntelPay.liabEosSource", { status: view.gratuityStatus })}
        </Chip>
        <Chip title={t("swIntelPay.liabRulePack")}>
          {t("swIntelPay.liabLeaveStatus", { status: view.leaveStatus })}
        </Chip>
        <Chip>{method}</Chip>
      </p>
      <Basis>{view.basis}</Basis>
      {d.actuarial === null ? null : (
        <Basis>{t("swIntelPay.liabAudFigure")} <Money
          value={d.actuarial.supplied} size="sm" />{t(
            "swIntelPay.liabAudEntitlement")} <Money
          value={d.entitlementTotal} size="sm" />{t(
            "swIntelPay.liabAudDiff")} <Money
          value={d.actuarial.difference} size="sm" />.</Basis>)}
      <Block id="ip-tick" title={t("swIntelPay.liabTickTitle")}
        lede={t(tick === null ? "swIntelPay.liabTickLedeShort"
          : "swIntelPay.liabTickLede", { date: day(today) })}>
        <Ticks />
      </Block>
      <Forecast view={view} />
      <Leavers view={view} />
      <Earmark view={view} />
      {persons ? <People view={view} /> : (
        <p className={s.muted}>{t("swIntelPay.liabFinanceSeat")}</p>)}
      <Block id="ip-src" title={t("swIntelPay.liabRestOn")}>
        <ul className={k.rows}>
          {view.sources.map((x) => (
            <li key={x.key} className={k.rowItem}><span>{x.note}</span>
              <Chip>{x.status}</Chip></li>))}
        </ul>
        <p className={s.muted}>{t("swIntelPay.liabAssumptions", {
          text: view.assumptions.join(" ") })}</p>
      </Block>
    </section>
  );

  function Ticks() {
    return (
      <ul className={s.bars}>
        {view.series.map((p) => {
          const all = view.series.map((x) => Number(x.total));
          const max = Math.max(...all);
          const min = Math.min(...all);
          const w = max === min ? 100
            : 8 + Math.round((Number(p.total) - min) / (max - min) * 92);
          return (
            <li key={p.date} className={s.bar}>
              <span>{day(p.date)}</span>
              <span className={s.barTrack} aria-hidden="true">
                <span className={s.barFill} style={{ inlineSize: `${w}%` }} />
              </span>
              <span className={s.num}><Money value={p.total} size="sm" />
              </span>
            </li>);
        })}
      </ul>
    );
  }
}

/** The required method: no default; a change is a log entry. */
function MethodBox() {
  const { settings, step, viewer } = useIp();
  const { t } = useLocale();
  const [pick, setPick] = useState<AccrualMethod | "">(
    settings.accrualMethod ?? "");
  const [fig, setFig] = useState("");
  const set = (m: AccrualMethod): void => {
    step({ kind: "setting", change: { key: "accrualMethod", value: m } },
      `Accrual method set to ${METHOD_WORD[m]}`);
  };
  const act = canAct(viewer) && (viewer.role === "hr" ||
    viewer.role === "gm");
  const cur = settings.accrualMethod;
  const parsed = /^\d+(\.\d{1,2})?$/.test(fig.trim());
  return (
    <Card variant="flat" as="section" labelledBy="ip-method">
      <div className={s.cardHead}>
        <h2 className={s.cardTitle} id="ip-method">
          {t("swIntelPay.liabAccrual")}</h2>
        <Chip>{cur === null ? t("swIntelPay.liabRequiredNone")
          : t("swIntelPay.liabChosen")}</Chip>
      </div>
      {cur === null ? <p className={s.note}>{NO_METHOD}</p> : null}
      <div className={s.field}>
        <label htmlFor="ip-method-pick">{t("swIntelPay.setMethod")}</label>
        <select id="ip-method-pick" className={s.select} value={pick}
          disabled={!act} onChange={(e) => setPick(e.target.value as
            AccrualMethod | "")}>
          <option value="">{t("swIntelPay.liabChooseMethod")}</option>
          {ACCRUAL_METHODS.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>))}
        </select>
        <span className={s.muted}>{ACCRUAL_METHODS.find((m) => m.id ===
          pick)?.text ?? t("swIntelPay.liabAuditorDecides")}
        </span>
      </div>
      {pick === "actuarial-supplied" ? (
        <div className={s.field}>
          <label htmlFor="ip-act">{t("swIntelPay.liabAuditorFigure")}</label>
          <input id="ip-act" className={s.input} inputMode="decimal"
            value={fig} onChange={(e) => setFig(e.target.value)} />
        </div>) : null}
      <div className={s.actions}>
        <Btn kind="primary" label={t("swIntelPay.liabSetMethod")} disabled={!act
          || pick === ""
          || (pick === "actuarial-supplied" && !parsed)}
        onClick={() => {
          if (pick === "") return;
          if (pick === "actuarial-supplied") {
            step({ kind: "setting", change: { key: "actuarialFigure",
              value: typedFils(fig.trim()) } },
            "Auditor's figure saved");
          }
          set(pick);
        }} />
        <Btn label={t("swIntelPay.liabOpenSettings")}
          href={ipHref("settings")} />
      </div>
    </Card>
  );
}

function Forecast(p: { view: ReturnType<typeof buildTicker> }) {
  const day = useDay();
  const { t } = useLocale();
  const { view } = p;
  return (
    <Block id="ip-fc" title={t("swIntelPay.liabForecastTitle")}
      lede={t("swIntelPay.liabForecastLede")}>
      {view.blocked !== null ? <p className={s.note}>{view.blocked}</p> : (
        <div className={k.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPay.liabByMonth")}</caption>
            <thead><tr><th scope="col">{t("swIntelPay.liabColMonthEnd")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelPay.liabColLiability")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelPay.liabColChange")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelPay.liabColCash")}</th>
              <th scope="col">{t("swIntelPay.liabColWho")}</th></tr></thead>
            <tbody>
              {view.flow.map((m) => (
                <tr key={m.month}>
                  <td>{day(m.monthEnd)}</td>
                  <td className={s.num}><Money value={m.liability}
                    size="sm" /></td>
                  <td className={s.num}><Money value={m.change}
                    size="sm" signed /></td>
                  <td className={s.num}>{m.outflow === 0n
                    ? t("swIntelPay.latNone")
                    : <Money value={m.outflow} size="sm" />}</td>
                  <td>{m.payouts.map((x) => x.name).join(", ")}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      <h3 className={s.cardTitle}>{t("swIntelPay.liabDated")}</h3>
      <ul className={k.rows}>
        {view.events.slice(0, 14).map((e) => (
          <li key={`${e.date}${e.employeeId}${e.kind}`} className={k.rowItem}>
            <span>{e.text}</span><span className={s.muted}>{day(e.date)}
            </span></li>))}
      </ul>
    </Block>
  );
}

function Leavers(p: { view: ReturnType<typeof buildTicker> }) {
  const ip = useIp();
  const day = useDay();
  const { t } = useLocale();
  const [who, setWho] = useState("");
  const [on, setOn] = useState("");
  const [why, setWhy] = useState("");
  const staff = ip.c.employees.filter((e) => e.leavingDate === null);
  const ok = who !== "" && /^\d{4}-\d{2}-\d{2}$/.test(on) &&
    on > ip.today && why.trim() !== "";
  const mine = ofKind(ip.log, "leaver");
  return (
    <Block id="ip-leavers" title={t("swIntelPay.liabLeavers")}
      lede={t("swIntelPay.liabLeaversLede")}>
      <ul className={k.rows}>
        {p.view.leavers.map((l) => (
          <li key={`${l.employeeId}${l.lastDay}`} className={k.rowItem}>
            <span>{ip.name(l.employeeId)}: {l.reason}</span>
            <span className={s.muted}>
              {t("swIntelPay.liabLastDay", { date: day(l.lastDay) })}
              {mine.some((m) => m.employeeId === l.employeeId &&
                m.lastDay === l.lastDay) ? (
                <>{" "}<Btn label={t("swIntelPay.undo")} onClick={() => {
                  const e = mine.find((m) => m.employeeId === l.employeeId
                    && m.lastDay === l.lastDay);
                  if (e !== undefined) ip.undo(e.seq);
                }} /></>) : null}</span></li>))}
      </ul>
      {ip.viewer.role === "hr" ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-lv-who">
            {t("swIntelPay.latPerson")}</label>
            <select id="ip-lv-who" className={s.select} value={who}
              onChange={(e) => setWho(e.target.value)}>
              <option value="">{t("swIntelPay.liabChoosePerson")}</option>
              {staff.map((e) => <option key={e.id} value={e.id}>
                {e.fullName}</option>)}
            </select></div>
          <div className={s.field}><label htmlFor="ip-lv-on">
            {t("swIntelPay.liabLastWorking")}</label>
            <input id="ip-lv-on" className={s.input} type="date" value={on}
              onChange={(e) => setOn(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-lv-why">
            {t("swIntelPay.liabReason")}</label>
            <input id="ip-lv-why" className={s.input} value={why}
              onChange={(e) => setWhy(e.target.value)} /></div>
          <Btn kind="primary" label={t("swIntelPay.liabAddLeaver")}
            disabled={!ok}
            onClick={() => {
              ip.step({ kind: "leaver", employeeId: who, lastDay: on,
                reason: why.trim() }, "Planned leaver added");
              setWho(""); setOn(""); setWhy("");
            }} />
        </div>) : null}
    </Block>
  );
}

function Earmark(p: { view: ReturnType<typeof buildTicker> }) {
  const ip = useIp();
  const { t } = useLocale();
  const { settings, viewer, log } = ip;
  const day = useDay();
  const mask = useMaskText();
  const marks = ofKind(log, "earmark");
  const dec = ofKind(log, "earmark-decision");
  const can = settings.earmarkProposals && p.view.blocked === null;
  return (
    <Block id="ip-earmark" title={t("swIntelPay.liabEarmarkTitle")}
      lede={t("swIntelPay.liabEarmarkLede")}>
      {!settings.earmarkProposals ? (
        <p className={s.note}>{t("swIntelPay.liabEarmarkOff")}
          {" "}<a href={ipHref("settings")}>
            {t("swIntelPay.liabEarmarkTurnOn")}</a>
          {" "}{t("swIntelPay.liabEarmarkRest")}</p>) : null}
      {p.view.blocked !== null ? <p className={s.muted}>
        {t("swIntelPay.liabBlocked")}</p> : null}
      <ul className={k.rows}>
        {marks.map((m) => {
          const d = dec.find((x) => x.earmarkSeq === m.seq);
          const word = d === undefined ? t("swIntelPay.liabWaitingSign")
            : d.verdict === "signed" ? t("swIntelPay.liabSignedWaiting")
              : t("swIntelPay.liabDeclined");
          return (
            <li key={m.seq} className={k.rowItem}>
              <span>{mask(t("swIntelPay.liabProposal", {
                amount: formatAed(m.amount), date: day(m.asOf) }))
              }: {word}</span>
              {d !== undefined && d.verdict === "declined" && (
                <DeclineReason reason={d.reason} />)}
              <span className={s.actions}>
                {d === undefined && canSign(viewer) ? (<>
                  <Btn kind="primary" label={t("swIntelPay.liabSignOff")}
                    onClick={() => ip.step(
                    { kind: "earmark-decision", earmarkSeq: m.seq,
                      verdict: "signed" }, "Signed off. No money moved")} />
                  <DeclineControl label={t("swIntelPay.liabDecline")}
                    className={`${b.btn} ${b.secondary}`}
                    title={t("swIntelPay.liabDeclineTitle")}
                    submitLabel={t("swIntelPay.liabDecline")}
                    onDecline={(reason) => ip.step(
                    { kind: "earmark-decision", earmarkSeq: m.seq,
                      verdict: "declined", reason }, "Declined")} /></>)
                  : null}
                {d !== undefined && canSign(viewer) ? (
                  <Btn label={t("swIntelPay.liabTakeBack")}
                    onClick={() => ip.undo(d.seq)} />) : null}
                {d === undefined && viewer.role === "hr" ? (
                  <Btn label={t("swIntelPay.liabWithdraw")}
                    onClick={() => ip.undo(m.seq)} />)
                  : null}
              </span></li>);
        })}
      </ul>
      {viewer.role === "hr" ? (
        <div className={s.actions}>
          <Btn kind="primary" label={t("swIntelPay.liabPropose")}
            disabled={!can}
            title={can ? "" : t("swIntelPay.liabProposeNeeds")}
            onClick={() => ip.step({ kind: "earmark",
              amount: p.view.day.total, asOf: ip.today },
            "Earmark proposed. It needs the General manager's sign-off")} />
        </div>) : null}
    </Block>
  );
}

function People(p: { view: ReturnType<typeof buildTicker> }) {
  const { name } = useIp();
  const { t } = useLocale();
  return (
    <Block id="ip-people" title={t("swIntelPay.liabByPerson")}
      lede={t("swIntelPay.liabByPersonLede")}>
      <div className={k.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelPay.liabByPersonCap")}</caption>
          <thead><tr><th scope="col">{t("swIntelPay.latPerson")}</th>
            <th scope="col" className={s.num}>{t("swIntelPay.liabEos")}</th>
            <th scope="col" className={s.num}>
              {t("swIntelPay.liabLeaveDays")}</th>
            <th scope="col" className={s.num}>
              {t("swIntelPay.liabLeaveValue")}</th>
            <th scope="col" className={s.num}>
              {t("swIntelPay.liabTotal")}</th></tr></thead>
          <tbody>
            {p.view.day.rows.map((r) => (
              <tr key={r.employeeId}>
                <td>{name(r.employeeId)}</td>
                <td className={s.num}>{r.gratuityCharge === null
                  ? <span className={s.muted}>{r.gratuity.outcome ===
                    "not-eligible" ? t("swIntelPay.liabNotEligible")
                    : r.gratuity.outcome === "not-applicable"
                      ? t("swIntelPay.liabNotApplicableUae")
                      : t("swIntelPay.liabNotSupported")}</span>
                  : <Money value={r.gratuityCharge} size="sm" />}</td>
                <td className={s.num}>{r.leaveHalves / 2}</td>
                <td className={s.num}><Money value={r.leaveValue}
                  size="sm" /></td>
                <td className={s.num}><Money value={r.total} size="sm" />
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Block>
  );
}
