import { Suspense, useState } from "react";
import {
  EngineError,
  NO_PACK_REASON,
  fils,
  gccGratuityNote,
  iloeNotes,
  iloePremium,
  iloeSubscribeBy,
  wpsAnnexSteps,
  wpsPaidTest,
  type Fils,
} from "@payroll/engine";
import { useRunDetail } from "../demo/useRunDetail";
import { parseAmountInput } from "../i18n/amount-input";
import h from "../people/hiring/hiring.module.css";
import { wpsShown } from "../tenant/tenant";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { Loading, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Guard, NotComputed, SubNav, Why } from "./Bits";
import { labelOf, reasonOf } from "./HirePage";
import { isEmiKey, nextMonthDay, notComputedKeys, packValue, plainAmount }
  from "./model";
import { useLr } from "./use";
import type { Key } from "./words";
import s from "./labourrules.module.css";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const amount = (text: string): Fils | null => {
  try {
    const f = parseAmountInput(text);
    return f > 0n ? f : null;
  } catch {
    return null;
  }
};

function Iloe() {
  const o = useLr();
  const { say, today, state } = o;
  const hidden = amountsHidden(state);
  const [basic, setBasic] = useState("");
  const [permit, setPermit] = useState("");
  const f = hidden ? null : amount(basic);
  const prem = f === null ? null : iloePremium(f, today);
  const notes = iloeNotes(today);
  const by = ISO.test(permit) ? iloeSubscribeBy(permit) : null;
  const trace = [...(prem?.trace ?? []), ...notes.trace,
    ...(by?.trace ?? [])];
  const lines = [say("exIloe1"), say("exIloe2"), say("iloeNoDeduction")];
  return (
    <section className={s.block} aria-labelledby="lr-iloe" data-iloe="">
      <h2 id="lr-iloe" className={s.name}>{say("iloeTitle")}</h2>
      <p className={s.line}>{say("asRead")}: {say("iloeWindow",
        { n: notes.value.windowMonths })}</p>
      <label className={h.field}>
        <span>{say("fldBasic")}</span>
        <input inputMode="decimal" value={hidden ? "" : basic}
          disabled={hidden || !o.staff}
          onChange={(e) => setBasic(e.target.value)} />
        {hidden ? <small>{say("iloeHidden")}</small>
          : basic !== "" && f === null && <small role="alert">
            {say("iloeBad")}</small>}
      </label>
      {prem === null ? <p className={s.line}>{say("iloeNeed")}</p> : (
        <dl className={s.kv} data-iloe-result={prem.value.category}>
          <dt>{say("iloeCat", { c: prem.value.category })}</dt>
          <dd />
          <dt>{say("iloeMonthly")}</dt>
          <dd><Money value={prem.value.monthlyFils} size="sm" /></dd>
          <dt>{say("iloeYearly")}</dt>
          <dd><Money value={prem.value.yearlyFils} size="sm" /></dd>
          <dt>{say("iloeBenefit")}</dt>
          <dd><Money value={prem.value.maxMonthlyBenefitFils}
            size="sm" /></dd>
        </dl>)}
      <dl className={s.kv}>
        <dt>{say("iloeFine")}</dt>
        <dd><Money value={notes.value.nonSubscriptionFineFils}
          size="sm" /></dd>
      </dl>
      <p className={s.line}>{say("iloeNoDeduction")}</p>
      <NotComputed lead={say("ncIloeEmployerDuty")}
        why={reasonOf(o, "iloeEmployerDuty")} />
      <label className={h.field}>
        <span>{say("fldPermitOn")}</span>
        <input type="date" value={permit}
          onChange={(e) => setPermit(e.target.value)} />
      </label>
      {by !== null && ("computed" in by.value && by.value.computed
        ? <p className={s.line} data-iloe-by="">{say("iloeBy",
          { date: o.day(by.value.date) })}</p>
        : <p className={s.line} data-iloe-by="">{say("iloeByNo",
          { why: by.value.reason === NO_PACK_REASON ? say("noticePack")
            : say("whyIloeEarlier") })}</p>)}
      <div className={s.actions}>
        <Why label={say("iloeTitle")} title={say("exIloeTitle")}
          lines={lines} trace={trace} />
      </div>
    </section>
  );
}

/** The 85% test, from the current run's net pay and the file. */
function WpsPanel() {
  const o = useLr();
  const { say, state } = o;
  const run = useRunDetail();
  const hidden = amountsHidden(state);
  const net = run.totals.net;
  const file = run.file.total;
  const [dueText, setDueText] = useState<string | null>(null);
  const [paidText, setPaidText] = useState<string | null>(null);
  const [dateText, setDateText] = useState<string | null>(null);
  const due = dueText === null ? net : amount(dueText);
  const paid = paidText === null ? file : amount(paidText);
  const day = Number(packValue("wpsDueDayOfNextMonth", o.today) ?? "1");
  const date = dateText ?? nextMonthDay(run.month, day);
  const dateOk = ISO.test(date);
  let res: ReturnType<typeof wpsPaidTest> | null = null;
  let steps: ReturnType<typeof wpsAnnexSteps> | null = null;
  try {
    if (due !== null && paid !== null) {
      res = wpsPaidTest(due, paid, dateOk ? date : undefined);
    }
    if (dateOk) steps = wpsAnnexSteps(date);
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
  }
  const v = res?.value ?? null;
  const lines = [say("exWps1"), say("exWps2"), say("exWps3")];
  const field = (key: Key, text: string | null, set: (t: string) => void,
    plain: bigint) => (
    <label className={h.field}>
      <span>{say(key)}</span>
      <input inputMode="decimal" disabled={hidden || !o.may}
        value={hidden ? "" : text ?? plainAmount(plain)}
        onChange={(e) => set(e.target.value)} />
    </label>);
  return (
    <>
      {hidden && <p className={s.line}>{say("wpsHiddenInput")}</p>}
      <div className={s.pick}>
        {field("wpsDue", dueText, setDueText, net)}
        {field("wpsPaid", paidText, setPaidText, file)}
        <label className={h.field}>
          <span>{say("wpsDate")}</span>
          <input type="date" value={date}
            onChange={(e) => setDateText(e.target.value)} />
        </label>
      </div>
      <dl className={s.kv} data-wps-held="">
        <dt>{say("wpsHeld")}</dt>
        <dd><Money value={fils(net - file)} size="sm" /></dd>
      </dl>
      {v === null ? <p className={s.line} role="alert">{say("wpsBad")}</p>
        : (
          <dl className={s.kv} data-wps-result={String(v.meetsThreshold)}>
            <dt>{say("wpsPct")}</dt>
            <dd>{hidden ? "••••" : `${v.paidPercent}%`}</dd>
            <dt>{say("wpsReach")}</dt>
            <dd>{v.meetsThreshold === null ? say("wpsBefore")
              : v.meetsThreshold ? say("wpsYes") : say("wpsNo")}</dd>
            <dt>{say("wpsMin")}</dt>
            <dd><Money value={v.minimumPaid} size="sm" /></dd>
            <dt>{say("wpsShort")}</dt>
            <dd><Money value={v.shortfallToThreshold} size="sm" /></dd>
          </dl>)}
      <p className={s.line}>{say("wpsNote")}</p>
      {res !== null && (
        <div className={s.actions}>
          <Why label={say("wpsTitle")} title={say("exWpsTitle")}
            lines={lines} trace={res.trace} />
        </div>)}
      {steps !== null && (
        <section className={s.block} aria-labelledby="lr-annex"
          data-annex="">
          <h3 id="lr-annex" className={s.name}>{say("annexTitle")}</h3>
          <ol className={s.steps}>
            {steps.value.map((x) => (
              <li key={x.dayAfterDue}>{say("annexLine", { n: x.dayAfterDue,
                date: o.day(x.date), step: say(`step${String(
                  x.dayAfterDue)}` as Key) })}</li>))}
          </ol>
          <div className={s.actions}>
            <Why label={say("annexTitle")} title={say("exAnnexTitle")}
              lines={[say("exAnnex1")]} trace={steps.trace} />
          </div>
        </section>)}
    </>
  );
}

function Wps() {
  const { say } = useLr();
  return (
    <section className={s.block} aria-labelledby="lr-wps" data-wps="">
      <h2 id="lr-wps" className={s.name}>{say("wpsTitle")}</h2>
      <p className={s.line}>{say("wpsLede")}</p>
      {!wpsShown() && <p className={s.line} data-wps-route="">
        {say("wpsOutside")}</p>}
      <Suspense fallback={<Loading label={say("wpsLoading")} />}>
        <WpsPanel /></Suspense>
    </section>
  );
}

/** What we do not compute: every unconfirmed key and the GCC note. */
function NotComputedList() {
  const o = useLr();
  const { say, today } = o;
  const gcc = gccGratuityNote(today);
  const keys = notComputedKeys();
  const emi = keys.filter(isEmiKey);
  const other = keys.filter((k) => !isEmiKey(k));
  const row = (k: string) => (
    <li key={k} className={s.card} data-static="">
      <NotComputed lead={labelOf(o, k)} why={reasonOf(o, k)} />
    </li>);
  return (
    <section className={s.block} aria-labelledby="lr-we"
      data-not-computed-list="">
      <h2 id="lr-we" className={s.name}>{say("weTitle")}</h2>
      <p className={s.line}>{say("weLede")}</p>
      <h3 className={s.name}>{say("gccTitle")}</h3>
      <p className={s.line}>{say("asRead")}: {say("gccText")}</p>
      <NotComputed lead={say("ncGccGratuityAmount")}
        why={reasonOf(o, "gccGratuityAmount")} />
      <Why label={say("gccTitle")} title={say("gccTitle")}
        lines={[say("gccText")]} trace={gcc.trace} />
      <h3 className={s.name}>{say("emiTitle")}</h3>
      <ul className={s.list}>{emi.map(row)}</ul>
      <h3 className={s.name}>{say("otherTitle")}</h3>
      <ul className={s.list}>
        {other.filter((k) => k !== "gccGratuityAmount").map(row)}</ul>
    </section>
  );
}

/** `#/labourrules/reference`: ILOE, the 85% test, what we do not compute. */
export function RefPage() {
  const { say } = useLr();
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("refTitle")} lede={say("refLede")} />
        <SubNav here="reference" />
        <Iloe />
        <Wps />
        <NotComputedList />
      </div>
    </Guard>
  );
}
