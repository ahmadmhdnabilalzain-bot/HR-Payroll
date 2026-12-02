import {
  BENEFIT_CATALOGUE,
  LOCKED_ITEMS,
  SLIDER_NOTES,
  sliderResult,
  type SliderResult,
  type TakeFrom,
} from "../data";
import { useState } from "react";
import type { DemoEmployee } from "../data";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { T } from "../../../i18n/t";
import type { PdfDoc } from "../../../pdf/types";
import b from "../../../ui/button.module.css";
import { DeclineControl } from "../../../ui/decline/DeclineControl";
import { DeclineReason } from "../../../ui/decline/DeclineReason";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { useMaskText } from "../../../ui/mask";
import { Money } from "../../../ui/Money";
import { PageHead } from "../../../ui/templates";
import { canAct, canSign } from "../access";
import { Basis, Btn, Chip, Guard, Section, useDay } from "../parts";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/slider`: at renewal or review, trade cash for leave days,
 * an allowance in kind, a higher family medical tier or an education
 * stipend with the total cost to the company held constant. The
 * consequences come first (basic salary, gratuity from the engine, the
 * contract wording, the rule pack's base rules). The result is a
 * PROPOSAL: it needs the employee's agreement and sign-off, and the pay
 * run never reads it.
 */
export function Slider() {
  return <Guard page="slider"><Body /></Guard>;
}

function Pair(p: { a: SliderResult["basicBefore"] | null;
  b: SliderResult["basicBefore"] | null; none: string }) {
  const { t } = useLocale();
  return p.a === null
    ? <span className={s.muted}>{p.none}</span> : (
      <span><Money value={p.a} size="sm" /> {t("swIntelPay.slTo")} <Money
        value={p.b ?? p.a} size="sm" /></span>);
}

function Body() {
  const ip = useIp();
  const { t } = useLocale();
  const { c, viewer, log } = ip;
  const own = viewer.role === "employee";
  const staff = c.employees.filter((e) => e.leavingDate === null);
  const [who, setWho] = useState(own ? viewer.me : "emp-016");
  const e = staff.find((x) => x.id === who) ?? staff[0]!;
  const [q, setQ] = useState<Record<string, number>>({});
  const [from, setFrom] = useState<TakeFrom>("allowances");
  const [read, setRead] = useState(false);
  const mask = useMaskText();
  const r = sliderResult(e, q, from, ip.today);
  const any = Object.values(q).some((n) => n > 0);
  const acts = canAct(viewer) && (viewer.role === "hr" || own);
  const mine = ofKind(log, "slider").filter((p) => !own ||
    p.personId === viewer.me);
  return (
    <section className={s.page} aria-labelledby="ip-sl">
      <PageHead id="ip-sl" title={t("swIntelPay.pageSlider")}
        state={!any ? { word: t("swW2E.slNothing") }
          : !r.feasible ? { word: t("swW2E.slOver"), tone: "warning" }
            : { word: t("swW2E.slDraft") }}
        lede={t("swIntelPay.slLede")} />
      {own ? null : (
        <div className={s.field}>
          <label htmlFor="ip-sl-who">{t("swIntelPay.latPerson")}</label>
          <select id="ip-sl-who" className={s.select} value={e.id}
            onChange={(x) => { setWho(x.target.value); setQ({});
              setRead(false); }}>
            {staff.map((x) => <option key={x.id} value={x.id}>
              {x.fullName}</option>)}
          </select>
        </div>)}
      <Now e={e} r={r} />
      <Section id="ip-sl-sl" title={t("swIntelPay.slTrade")}>
        <div className={s.two}>
          {BENEFIT_CATALOGUE.map((b) => (
            <div key={b.id} className={s.slider}>
              <label htmlFor={`sl-${b.id}`}>{b.label}: <strong>{String(
                q[b.id] ?? 0)}</strong> {mask(b.unit)}</label>
              <input id={`sl-${b.id}`} type="range" min={0} max={b.max}
                step={1} value={q[b.id] ?? 0} onChange={(x) => {
                  setRead(false);
                  setQ({ ...q, [b.id]: Number(x.target.value) });
                }} />
              <span className={s.muted}>{b.source}{b.vatTreatment === null
                ? ". VAT treatment: not modelled." : ""}</span>
            </div>))}
        </div>
        <fieldset className={s.field}>
          <legend className={s.fieldLabel}>
            {t("swIntelPay.slTakeFrom")}</legend>
          <label className={s.row}><input type="radio" name="from"
            checked={from === "allowances"} onChange={() => setFrom(
              "allowances")} /> {t("swIntelPay.slAllowFirst")}</label>
          <label className={s.row}><input type="radio" name="from"
            checked={from === "basic"} onChange={() => setFrom("basic")} />
            {" "}{t("swIntelPay.slBasicFirst")}</label>
        </fieldset>
        <details>
          <summary>{t("swIntelPay.slLocked")}</summary>
          <ul className={s.list}>
            {LOCKED_ITEMS.map((l) => (
              <li key={l.label} className={s.item}><span>{l.label}</span>
                <span className={s.muted}>{l.why}</span></li>))}
          </ul>
        </details>
      </Section>
      <Consequences r={r} e={e} any={any} />
      {!any || !r.feasible ? null : (
        <section className={s.card} aria-labelledby="ip-sl-save">
          <h2 className={s.cardTitle} id="ip-sl-save">
            {t("swIntelPay.slMakeProposal")}</h2>
          <label className={s.row}>
            <input type="checkbox" checked={read}
              onChange={(x) => setRead(x.target.checked)} />
            {t("swIntelPay.slHaveRead")}
          </label>
          <div className={s.actions}>
            <Btn kind="primary" label={t("swIntelPay.slSaveProposal")}
              disabled={!read
              || !acts} onClick={() => {
              ip.step({ kind: "slider", personId: e.id, choices: q,
                takeFrom: from }, "Proposal saved. Nothing has changed yet");
              setQ({}); setRead(false);
            }} />
          </div>
        </section>)}
      <Proposals list={mine} />
      <Basis>{SLIDER_NOTES.join(" ")}</Basis>
    </section>
  );
}

function Now(p: { e: DemoEmployee; r: SliderResult }) {
  const { t } = useLocale();
  return (
    <ul className={s.strip}>
      <li className={s.stat}><span className={s.statValue}><Money
        value={p.r.basicBefore} size="lg" /></span><span
        className={s.statLabel}>{t("swIntelPay.slBasicMonth")}</span></li>
      <li className={s.stat}><span className={s.statValue}><Money
        value={p.r.allowancesBefore} size="lg" /></span><span
        className={s.statLabel}>{t("swIntelPay.slAllowMonth")}</span></li>
      <li className={s.stat}><span className={s.statValue}><Money
        value={p.r.ctcBefore} size="lg" /></span><span
        className={s.statLabel}>{t("swIntelPay.slCostCash")}</span></li>
    </ul>
  );
}

function Consequences(p: { r: SliderResult; e: DemoEmployee; any: boolean }) {
  const { r } = p;
  const { t } = useLocale();
  const mask = useMaskText();
  return (
    <Section id="ip-sl-cons" title={t("swIntelPay.slWhatChanges")}
      lede={t("swIntelPay.slWhatChangesLede")}>
      {!p.any ? <p className={s.muted}>{t("swIntelPay.slMove")}</p>
        : !r.feasible ? <p className={s.note}>{r.reason}</p>
        : (
          <>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <caption className="visually-hidden">
                  {t("swIntelPay.slConsequences")}</caption>
                <thead><tr><th scope="col">{t("swIntelPay.slColWhat")}</th>
                  <th scope="col">{t("swIntelPay.slColBeforeAfter")}</th>
                  <th scope="col">{t("swIntelPay.slColWhy")}</th></tr></thead>
                <tbody>
                  <tr><td>{t("swIntelPay.slBasicMonth")}</td><td><Pair
                    a={r.basicBefore} b={r.basicAfter} none="" /></td>
                  <td>{t("swIntelPay.slCashTaken")}</td></tr>
                  <tr><td>{t("swIntelPay.slAllowMonth")}</td><td><Pair
                    a={r.allowancesBefore} b={r.allowancesAfter} none="" />
                  </td><td /></tr>
                  <tr><td>{t("swIntelPay.slCostMonth")}</td><td><Pair
                    a={r.ctcBefore} b={r.ctcAfter} none="" /></td>
                  <td>{t("swIntelPay.slHeldSame")} (<Money
                    value={r.benefits} size="sm" />).</td></tr>
                  <tr><td>{t("swIntelPay.slGratNow")}</td><td><Pair
                    a={r.gratuityNow.before} b={r.gratuityNow.after}
                    none={t("swIntelPay.latNotApplicable")} /></td>
                  <td>{r.gratuityNow.note}
                    {" "}{t("swIntelPay.slBasicOnly")}</td></tr>
                  <tr><td>{t("swIntelPay.slGratFive")}</td><td><Pair
                    a={r.gratuityFive.before} b={r.gratuityFive.after}
                    none={t("swIntelPay.latNotApplicable")} /></td>
                  <td>{t("swIntelPay.slEngineDate")}</td></tr>
                  <tr><td>{t("swIntelPay.slOneDay")}</td><td><Pair
                    a={r.leaveDayBefore} b={r.leaveDayAfter} none="" /></td>
                  <td>{t("swIntelPay.slPaidBasic")}</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className={s.cardTitle}>{t("swIntelPay.slBaseRules")}</h3>
            <ul className={s.list}>
              {r.rules.map((x) => (
                <li key={x.key} className={s.item}>
                  <span>{x.moves}</span>
                  <span className={s.row}><Chip>{x.key}: {x.value}</Chip>
                    <Chip>{x.status}</Chip></span></li>))}
            </ul>
            <h3 className={s.cardTitle}>
              {t("swIntelPay.slContractChange")}</h3>
            <ul className={s.list}>
              {r.contract.map((line) => <li key={line} className={s.item}>
                {mask(line)}</li>)}
            </ul>
          </>)}
    </Section>
  );
}

function Proposals(p: { list: ReturnType<typeof ofKind<"slider">> }) {
  const ip = useIp();
  const { t } = useLocale();
  const day = useDay();
  const mask = useMaskText();
  const { c, log, viewer } = ip;
  const agrees = ofKind(log, "slider-agree");
  const signs = ofKind(log, "slider-sign");
  return (
    <Section id="ip-sl-prop" title={t("swIntelPay.slProposals")}
      lede={t("swIntelPay.slProposalsLede")}>
      {p.list.length === 0 ? <p className={s.muted}>
        {t("swIntelPay.slNoProposal")}</p> : (
        <ul className={s.cards}>
          {p.list.map((x) => {
            const e = c.employees.find((y) => y.id === x.personId)!;
            const r = sliderResult(e, x.choices, x.takeFrom, ip.today);
            const ag = agrees.find((a) => a.sliderSeq === x.seq);
            const sg = signs.find((a) => a.sliderSeq === x.seq);
            const status = sg !== undefined ? (sg.verdict === "signed"
              ? t("swIntelPay.slSignedOff") : t("swIntelPay.liabDeclined"))
              : ag !== undefined ? t("swIntelPay.slAgreedWaiting")
                : t("swIntelPay.slWaitingAgree");
            return (
              <li key={x.seq} className={s.card}>
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>{e.fullName}</h3>
                  <Chip>{status}</Chip>
                </div>
                <ul className={s.list}>
                  {r.contract.slice(0, -1).map((line) => <li key={line}
                    className={s.item}>{mask(line)}</li>)}
                </ul>
                {ag === undefined ? null : <p className={s.muted}>
                  {t("swIntelPay.slAgreedOn", { date: day(ag.agreedOn) })}</p>}
                {sg !== undefined && sg.verdict === "declined" && (
                  <DeclineReason reason={sg.reason} />)}
                <div className={s.actions}>
                  {ag === undefined && (viewer.role === "hr" ||
                    viewer.me === x.personId) && canAct(viewer) ? (
                      <Btn kind="primary" label={viewer.me === x.personId
                        ? t("swIntelPay.slIAgree")
                          : t("swIntelPay.slRecordAgree")}
                      onClick={() => ip.step({ kind: "slider-agree",
                        sliderSeq: x.seq, agreedOn: ip.today },
                      "Agreement recorded")} />) : null}
                  {sg === undefined && canSign(viewer) ? (<>
                    <Btn kind="primary" label={t("swIntelPay.liabSignOff")}
                      disabled={ag === undefined} title={ag === undefined
                      ? t("swIntelPay.slNeedsAgree") : ""}
                    onClick={() => ip.step({ kind: "slider-sign",
                      sliderSeq: x.seq, verdict: "signed" }, "Signed off")}
                    />
                    <DeclineControl label={t("swIntelPay.liabDecline")}
                      className={`${b.btn} ${b.secondary}`}
                      title={t("swIntelPay.slDeclineTitle")}
                      submitLabel={t("swIntelPay.liabDecline")}
                      onDecline={(reason) => ip.step({
                      kind: "slider-sign", sliderSeq: x.seq,
                      verdict: "declined", reason }, "Declined")} /></>) : null}
                  {sg !== undefined && canSign(viewer) ? (
                    <Btn label={t("swIntelPay.liabTakeBack")} onClick={() =>
                      ip.undo(sg.seq)} />) : null}
                  {sg === undefined && ag !== undefined && canAct(viewer) &&
                    (viewer.role === "hr" || viewer.me === x.personId) ? (
                      <Btn label={t("swIntelPay.slWithdrawAgree")}
                        onClick={() =>
                        ip.undo(ag.seq)} />) : null}
                  {sg === undefined && ag === undefined && canAct(viewer) &&
                    (viewer.role === "hr" || viewer.me === x.personId) ? (
                      <Btn label={t("swIntelPay.slWithdrawProposal")}
                        onClick={() =>
                        ip.undo(x.seq)} />) : null}
                  <DownloadDoc menu={false} filename={`proposal-${e.id}`}
                    doc={() => proposalDoc(t, e.fullName, r, status)} />
                </div>
              </li>);
          })}
        </ul>)}
    </Section>
  );
}

function proposalDoc(t: T, name: string, r: SliderResult, status: string)
  : PdfDoc {
  return { kind: "report", title: t("swIntelPay.slDocTitle"),
    subtitle: `${name}: ${status}`,
    sections: [{ heading: t("swIntelPay.slDocChanges"), kvs: [
      [t("swIntelPay.slDocBasicBefore"), { fils: r.basicBefore }],
      [t("swIntelPay.slDocBasicAfter"), { fils: r.basicAfter }],
      [t("swIntelPay.slDocCostBefore"), { fils: r.ctcBefore }],
      [t("swIntelPay.slDocCostAfter"), { fils: r.ctcAfter }]] },
    { heading: t("swIntelPay.slDocContract"), paragraphs: r.contract },
    { heading: t("swIntelPay.basis"), paragraphs: [...SLIDER_NOTES] }] };
}
