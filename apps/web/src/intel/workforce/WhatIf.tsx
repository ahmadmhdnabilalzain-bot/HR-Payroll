import { fils, formatAed, type ExitKind, type Fils } from "@payroll/engine";
import { useId, useMemo, useState } from "react";
import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { useMaskText } from "../../ui/mask";
import { PageHead } from "../../ui/templates";
import { isOffice } from "./access";
import { whatIfDoc } from "./docs";
import { explainFigure } from "./explain";
import { Closed, StateMark, StatusMark, Strip } from "./parts";
import { Nav } from "./Nav";
import {
  DEDUCTION_WORDS,
  defaultKind,
  EXIT_WORDS,
  kindsFor,
  NO_EVIDENCE,
  simulateContract,
  simulateEnd,
  type DeductionKind,
  type Evidence,
} from "./whatif";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";
import { Card, SectionHeader } from "../../ui/kit";

/** Pounds-and-pence text to fils, or null when it is not an amount. */
export function fromAed(text: string): Fils | null {
  const m = /^\s*(\d+)(?:\.(\d{1,2}))?\s*$/.exec(text.replace(/,/g, ""));
  return m === null ? null
    : fils(BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0")));
}

const EVIDENCE_WORDS: [keyof Evidence, MessageKey][] = [
  ["writtenNotice", "swIntelGov.wiEvNotice"],
  ["agreementWritten", "swIntelGov.wiEvAgreement"],
  ["reasonRecorded", "swIntelGov.wiEvReason"],
  ["investigationRecorded", "swIntelGov.wiEvInvestigation"],
  ["cbuaeNotified", "swIntelGov.wiEvCbuae"],
  ["exitInterviewBooked", "swIntelGov.wiEvExit"],
];

/**
 * `#/intel/whatif`: before a contract change, a change of hours or a
 * termination, the exact consequences from the engine and the rules
 * checklist. A forecast of any outcome is never given.
 */
export function WhatIf() {
  const { state } = useDemo();
  const { t } = useLocale();
  const { seed, asOf, ctx, who } = useIntel();
  const mask = useMaskText();
  const id = useId();
  const [personId, setPersonId] = useState(seed.people.find((p) =>
    !p.uaeNational && p.grade <= 4)?.id ?? seed.people[0]!.id);
  const person = seed.people.find((p) => p.id === personId)!;
  const [mode, setMode] = useState<"end" | "contract">("end");
  const [kind, setKind] = useState<ExitKind | null>(null);
  const [given, setGiven] = useState(asOf);
  const [agreed, setAgreed] = useState("");
  const [lieu, setLieu] = useState(false);
  const [complaint, setComplaint] = useState(false);
  const [dedKind, setDedKind] = useState<DeductionKind>("overpayment");
  const [dedAmount, setDedAmount] = useState("");
  const [deds, setDeds] = useState<{ kind: DeductionKind; amount: Fils }[]>(
    []);
  const [claim, setClaim] = useState("");
  const [ev, setEv] = useState<Evidence>(NO_EVIDENCE);
  const [newBasic, setNewBasic] = useState("");
  const [hours, setHours] = useState("8");
  const [days, setDays] = useState("5");
  const kinds = kindsFor(person, given);
  const chosen: ExitKind = kind !== null && kinds.includes(kind) ? kind
    : defaultKind(person, given);
  const out = useMemo(() => mode === "end"
    ? simulateEnd(person, { kind: chosen, noticeGivenDate: given,
      agreedNoticeDays: agreed.trim() === "" ? null : Number(agreed),
      payInLieu: lieu, deductions: deds, claimOverride: fromAed(claim),
      complaintScenario: complaint, evidence: ev }, ctx)
    : simulateContract(person, { newBasic: fromAed(newBasic),
      hoursPerDay: Number(hours) || null, daysPerWeek: Number(days) || null,
      evidence: ev }, ctx),
  [mode, person, chosen, given, agreed, lieu, deds, claim, complaint, ev,
    newBasic, hours, days, ctx]);
  if (!state.intel.flags["intel.whatif"]) return <Closed off />;
  if (!isOffice(who)) return <Closed off={false} />;
  const kindWord = EXIT_WORDS[chosen];
  const addDed = (): void => {
    const a = fromAed(dedAmount);
    if (a === null || a === 0n) return;
    setDeds([...deds, { kind: dedKind, amount: a }]);
    setDedAmount("");
  };
  const flip = (k: keyof Evidence, v: boolean): void =>
    setEv({ ...ev, [k]: v });
  const regulated = out.checklist.some((c) => c.regulated);
  return (
    <section className={s.page} aria-labelledby="wi-h">
      <PageHead id="wi-h" title={t("swIntelGov.wiTitle")}
        state={out.missing > 0 ? { word: t("swW2B.wiMissingN",
          { n: String(out.missing) }), tone: "warning" }
          : { word: t("swW2B.wiNothingMissing"), tone: "success" }}
        lede={t("swIntelGov.wiLede")}
        actions={<DownloadDoc filename={`what-if-${person.number}`}
          doc={() => whatIfDoc(person, out, mode === "end" ? kindWord
            : t("swIntelGov.wiChangePay"), asOf)} />} />
      <Nav current="whatif" />
      <Card variant="flat" informational pad="none">
        <p className={s.note}>{t("swIntelGov.wfBasis")}</p>
      </Card>
      <div className={s.split}>
        <Card as="section" labelledBy="wi-change" pad="md" container>
          <SectionHeader level={2} id="wi-change"
            title={t("swIntelGov.wiChange")} />
          <form className={s.form} aria-label={t("swIntelGov.wiChange")}
            onSubmit={(e) => e.preventDefault()}>
            <label className={s.field} htmlFor={`${id}-p`}>
              <span>{t("swIntelGov.dbColPerson")}</span>
              <select id={`${id}-p`} className={s.input} value={personId}
                onChange={(e) => { setPersonId(e.target.value);
                  setKind(null); }}>
                {seed.people.map((p) => <option key={p.id} value={p.id}>
                  {p.name}, {p.gradeCode}</option>)}
              </select></label>
            <label className={s.field} htmlFor={`${id}-m`}><span>
              {t("swIntelGov.wiWhat")}</span>
              <select id={`${id}-m`} className={s.input} value={mode}
                onChange={(e) => setMode(e.target.value as "end" | "contract")}>
                <option value="end">{t("swIntelGov.wiEnds")}</option>
                <option value="contract">{t("swIntelGov.wiPayChange")}</option>
              </select></label>
            {mode === "end" ? (<>
              <label className={s.field} htmlFor={`${id}-k`}><span>
                {t("swIntelGov.wiHow")}</span>
                <select id={`${id}-k`} className={s.input} value={chosen}
                  onChange={(e) => setKind(e.target.value as ExitKind)}>
                  {kinds.map((k) => <option key={k} value={k}>
                    {EXIT_WORDS[k]}</option>)}
                </select></label>
              <label className={s.field} htmlFor={`${id}-g`}><span>
                {t("swIntelGov.wiNoticeOn")}</span>
                <input id={`${id}-g`} className={s.input} type="date"
                  value={given} onChange={(e) => e.target.value !== "" &&
                    setGiven(e.target.value)} /></label>
              {(chosen === "resignation" || chosen === "termination") && (
                <label className={s.field} htmlFor={`${id}-a`}><span>
                  {t("swIntelGov.wiShorter")}</span>
                  <input id={`${id}-a`} className={s.input} inputMode="numeric"
                    value={agreed} onChange={(e) => setAgreed(e.target.value)}
                    placeholder={String(person.contractNoticeDays)} /></label>)}
              <label className={s.check}><input type="checkbox" checked={lieu}
                onChange={(e) => setLieu(e.target.checked)} />
                {t("swIntelGov.wiLieu")}</label>
              <label className={s.check}><input type="checkbox"
                checked={complaint} onChange={(e) =>
                  setComplaint(e.target.checked)} />
                {t("swIntelGov.wiComplaint")}</label>
              <fieldset className={s.form}>
                <legend className={s.muted}>
                  {t("swIntelGov.wiDeduction")}</legend>
                <div className={s.row}>
                  <select aria-label={t("swIntelGov.wiDedKind")}
                    className={s.input}
                    value={dedKind} onChange={(e) =>
                      setDedKind(e.target.value as DeductionKind)}>
                    {(Object.keys(DEDUCTION_WORDS) as DeductionKind[]).map(
                      (k) => <option key={k} value={k}>
                        {DEDUCTION_WORDS[k]}</option>)}
                  </select>
                  <input aria-label={t("swIntelGov.wiDedAmount")}
                    className={s.input}
                    inputMode="decimal" placeholder="AED" value={dedAmount}
                    onChange={(e) => setDedAmount(e.target.value)} />
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    disabled={fromAed(dedAmount) === null}
                    onClick={addDed}>{t("swIntelGov.wiCheck")}</button>
                  {deds.length > 0 && <button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => setDeds([])}>
                    {t("swIntelGov.wiClear")}</button>}
                </div>
              </fieldset>
              <label className={s.field} htmlFor={`${id}-c`}><span>
                {t("swIntelGov.wiClaim")}</span>
                <input id={`${id}-c`} className={s.input} inputMode="decimal"
                  value={claim} onChange={(e) => setClaim(e.target.value)}
                /></label>
            </>) : (<>
              <label className={s.field} htmlFor={`${id}-b`}><span>
                {t("swIntelGov.wiNewBasic", {
                  now: mask(formatAed(person.basicMonthly)) })}</span>
                <input id={`${id}-b`} className={s.input} inputMode="decimal"
                  value={newBasic} onChange={(e) => setNewBasic(e.target.value)}
                /></label>
              <div className={s.row}>
                <label className={s.field}>
                  <span>{t("swIntelGov.wiHours")}</span>
                  <input className={s.input} inputMode="decimal" value={hours}
                    onChange={(e) => setHours(e.target.value)} /></label>
                <label className={s.field}><span>{t("swIntelGov.wiDays")}</span>
                  <input className={s.input} inputMode="numeric" value={days}
                    onChange={(e) => setDays(e.target.value)} /></label>
              </div>
            </>)}
            <fieldset className={s.form}>
              <legend className={s.muted}>{t("swIntelGov.wiDone")}</legend>
              {EVIDENCE_WORDS.filter(([k]) => mode === "end" ||
                k === "agreementWritten").map(([k, w]) => (
                <label key={k} className={s.check}><input type="checkbox"
                  checked={ev[k] as boolean}
                  onChange={(e) => flip(k, e.target.checked)} />
                {t(w)}</label>))}
              {regulated && mode === "end" && (
                <label className={s.field}><span>
                  {t("swIntelGov.wiRef")}</span>
                  <input className={s.input} value={ev.nonObjectionRef}
                    onChange={(e) => setEv({ ...ev,
                      nonObjectionRef: e.target.value })} /></label>)}
            </fieldset>
          </form>
        </Card>
        <div className={s.stack}>
          <Strip flat items={[[t("swIntelGov.wiMissing"), out.missing],
            [t("swIntelGov.wiChecked"), out.checklist.length],
            [t("swIntelGov.wiFigures"), out.figures.length]]} />
          {out.reasons.map((r) => (
            <Card key={r} variant="tinted" tone="attention" pad="sm">
              <p className={s.infoText}>{r}</p>
            </Card>))}
          {!out.canConfirmDate && (
            <Card variant="tinted" tone="attention" pad="sm">
              <p className={s.infoText}>{t("swIntelGov.wiNoDate")}</p>
            </Card>)}
          <Card pad="none" container>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">
                {t("swIntelGov.wiFigures")}</caption>
              <thead><tr><th scope="col">{t("swIntelGov.wiColFigure")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelGov.wiColAmount")}</th>
                <th scope="col">{t("swIntelGov.wiColResult")}</th>
                <th scope="col">{t("swIntelGov.wiColStatus")}</th>
              </tr></thead>
              <tbody>
                {out.figures.map((f) => (
                  <tr key={f.id}>
                    <td><ExplainLink explanation={explainFigure(f, person,
                      asOf)}>{f.label}</ExplainLink></td>
                    <td className={s.num}>{f.money === null ? ""
                      : <Money value={f.money} size="sm" />}</td>
                    <td>{mask(f.text)}{f.note !== null && <p
                      className={s.muted}>{mask(f.note)}</p>}</td>
                    <td><StatusMark status={f.status} /></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          </Card>
          <Card as="section" labelledBy="wi-list" informational>
          <SectionHeader level={2} id="wi-list"
            title={t("swIntelGov.wiChecklist")} />
          <ul className={s.lines}>
            {out.checklist.map((c) => (
              <li key={c.id} className={s.line}>
                <span>{c.text}<span className={s.muted}> {c.citation}</span>
                </span>
                <span className={s.row}><StateMark state={c.state} />
                  <StatusMark status={c.status} /></span>
              </li>))}
          </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}
