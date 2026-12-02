import { useState } from "react";
import type { ReactNode } from "react";
import type { ReconException, ReconPeriod, ResolutionKind }
  from "../demo/data/recon-types";
import { hrefOf } from "../demo/route";
import { stateOf } from "../otherpay/model";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { IssuedNote, useFileIssued } from "../payrun/flow/IssuedNote";
import { RowIban } from "../payrun/RowIban";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { maskNode, useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import { PersonMeta } from "../ui/GradeChip";
import { Avatar, Card, SectionHeader, StatTile } from "../ui/kit";
import { dayMonth, whoIs } from "../pay/derive";
import { NotFound } from "../pay/parts";
import {
  mayPrepare,
  periodHref,
  ruleOf,
  useRecon,
  useWho,
} from "./model";
import s from "./recon.module.css";
import { useReconWords } from "./words";
import { payrollBank } from "../tenant/say";

const OTHER: ResolutionKind[] = ["bank-charge", "not-payroll"];

/** The actions in place: the proposed fix first, as one tap. */
function Actions(p: { e: ReconException; period: ReconPeriod }) {
  const { e, period } = p;
  const { t } = useLocale();
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const [fixing, setFixing] = useState(false);
  const issued = useFileIssued();
  const r = useRecon(period);
  const words = useReconWords();
  const item = data.recon.expected(period).find((x) => x.id === e.itemId);
  const emp = item?.employeeId ?? null;
  const settle = (kind: ResolutionKind, extra?: () => void): void => {
    dispatch({ type: "recon-resolve", period, entries: [{ id: e.id,
      res: { kind, ...who } }] });
    extra?.();
    toast.show(`${data.recon.resolutionWord[kind]}`, () => dispatch(
      { type: "recon-unresolve", period, ids: [e.id] }));
  };
  if (r.locked) return <p className={s.note}>
    {t("swRecon.excLocked")}</p>;
  if (!mayPrepare(state)) return <p className={s.note}>
    {t("swRecon.excHrSettles")}</p>;
  if (e.resolution !== null) {
    return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => {
          dispatch({ type: "recon-unresolve", period, ids: [e.id] });
          if (e.resolution?.kind === "hold" && emp !== null) {
            dispatch({ type: "salary-release", employeeId: emp });
          }
        }}>{t("swRecon.excReopen")}</button>
    );
  }
  const rule = ruleOf(e, who);
  const reissue = e.proposal.kind === "reissue" && emp !== null;
  const entered = emp !== null && state.ibans[emp] !== undefined;
  const holdable = emp !== null && e.klass !== "bank-only";
  /* The file is issued, so the way back is a rectification: once one for
   * this person is recorded as paid, the exception can be settled. */
  const rectified = state.otherPay.items.find((o) => o.type ===
    "rectification" && o.payee === emp && stateOf(o) === "paid");
  return (
    <>
      {reissue && !entered && issued && rectified !== undefined && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => settle("reissue")}>
          {t("swRecon.excRectified", { id: rectified.id })}</button>
      )}
      {reissue && !entered && issued && rectified === undefined && (
        <IssuedNote />)}
      {reissue && !entered && !issued && (
        fixing ? (
          <RowIban employeeId={emp} name={item?.name ?? ""}
            onSave={(value) => {
              dispatch({ type: "iban", employeeId: emp, value });
              setFixing(false);
            }} onCancel={() => setFixing(false)} />
        ) : (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setFixing(true)}>{e.proposal.label}</button>
        )
      )}
      {/* KEEP (owner call, LEDGER 24bf): "Re-issue in the next file"
        * stays for a returned line, unless that line is handled
        * elsewhere (a paid rectification, above). The note says so. */}
      {reissue && entered && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => settle("reissue")}>
          {t("swRecon.excReissue")}</button>
      )}
      {reissue && (
        <p className={s.note} data-note="reissue-keep">
          {words("reissue.keep")}</p>
      )}
      {!reissue && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => settle(e.proposal.kind)}>{e.proposal.label}
        </button>
      )}
      {rule !== null && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            const id = `rule-new-${String(state.recon.nextRule)}`;
            dispatch({ type: "recon-rule-add", rule });
            toast.show(t("swRecon.excRuleLearned"),
              () => dispatch({ type: "recon-rule-remove", id }));
          }}>{t("swRecon.excAndRemember", { label: e.proposal.label })}
          </button>
      )}
      {e.klass === "bank-only" && OTHER.filter((k) => k !== e.proposal.kind)
        .map((k) => (
          <button key={k} type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => settle(k)}>{k === "bank-charge"
              ? t("swRecon.excBankCharge")
              : t("swRecon.excNotPayroll")}</button>
        ))}
      {issued && holdable &&
        !(reissue && !entered) && <IssuedNote />}
      {!issued && holdable && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => settle("hold", () => dispatch({
            type: "salary-hold", hold: { employeeId: emp, reason:
              "Bank reconciliation: payment not confirmed", ...who } }))}>
          {t("swRecon.excHold")}</button>
      )}
    </>
  );
}

/** The bank message, drafted; one tap sends it in the app. */
function Draft(p: { e: ReconException; period: ReconPeriod }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const toast = useToast();
  const who = useWho();
  const { state, dispatch } = useDemo();
  const [text, setText] = useState(p.e.draft);
  const r = useRecon(p.period);
  const may = mayPrepare(state) && !r.locked && p.e.resolution === null;
  // Only a message sent to the bank is shown here: the marker of a
  // supplier payment link (recon/payLink.ts) is not one.
  const sent = p.e.resolution?.kind === "raised"
    ? p.e.resolution.message : undefined;
  return (
    <Card container as="section" pad="md" className={s.stack}
      ariaLabel={t("swRecon.excMessageTo", { bank: payrollBank() })}>
      <SectionHeader level={2}
        title={t("swRecon.excMessageTo", { bank: payrollBank() })} />
      {may ? (
        <>
          <label className="visually-hidden" htmlFor="bank-msg">
            {t("swRecon.excMessageTo", { bank: payrollBank() })}</label>
          <textarea id="bank-msg" className={s.draft} value={mask(text)}
            readOnly={mask(text) !== text}
            onChange={(ev) => setText(ev.target.value)} />
          <div className={s.acts}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "recon-resolve", period: p.period,
                  entries: [{ id: p.e.id, res: { kind: "raised", ...who,
                    message: text } }] });
                toast.show(t("swRecon.excMessageSent",
                  { bank: payrollBank() }), () =>
                  dispatch({ type: "recon-unresolve", period: p.period,
                    ids: [p.e.id] }));
              }}>{t("swRecon.excSendTo",
                { bank: payrollBank() })}</button>
          </div>
        </>
      ) : <p className={s.note}>{mask(sent ?? p.e.draft)}</p>}
      <p className={s.note}>{t("swRecon.excSentInside")}</p>
    </Card>
  );
}

/** Match a bank-side line to a payment by hand. */
function MatchByHand(p: { e: ReconException; period: ReconPeriod }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const r = useRecon(p.period);
  const [pick, setPick] = useState("");
  const lineId = p.e.lineIds[0];
  const free = r.result.exceptions.filter((x) => x.klass === "payroll-only")
    .map((x) => data.recon.expected(p.period).find((i) => i.id === x.itemId))
    .filter((x) => x !== undefined);
  if (p.e.klass !== "bank-only" || lineId === undefined || r.locked ||
    !mayPrepare(state) || p.e.resolution !== null || free.length === 0) {
    return null;
  }
  return (
    <Card container as="section" pad="md" className={s.stack}
      ariaLabel={t("swRecon.excMatchHand")}>
      <SectionHeader level={2} title={t("swRecon.excMatchTitle")} />
      <label htmlFor="match-pick" className={s.note}>
        {t("swRecon.excMatchPick")}</label>
      <select id="match-pick" className={s.pick} value={pick}
        onChange={(ev) => setPick(ev.target.value)}>
        <option value="">{t("swRecon.excChoosePayment")}</option>
        {free.map((x) => <option key={x.id} value={x.id}>{x.name}, {x.source}
        </option>)}
      </select>
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={pick === ""} onClick={() => {
            dispatch({ type: "recon-match", period: p.period, lineId,
              itemId: pick });
            toast.show(t("swRecon.excMatched"), () => dispatch({
              type: "recon-unmatch", period: p.period, lineId }));
          }}>{t("swRecon.excMatch")}</button>
      </div>
    </Card>
  );
}

/** `#/pay-run/recon/<period>/<exception id>`: one exception. */
export function ExceptionPage(p: { period: ReconPeriod; id: string }) {
  const { lang, t } = useLocale();
  const mask = useMaskText();
  const { data } = useDemo();
  const r = useRecon(p.period);
  const back = { label: t("swRecon.excBackLabel", { label: r.label }),
    href: periodHref(p.period) };
  const e = r.result.exceptions.find((x) => x.id === p.id);
  if (e === undefined || r.loaded === null) {
    return <NotFound what="exception" back={back} />;
  }
  const line = r.statement.lines.find((l) => l.id === e.lineIds[0]);
  const item = data.recon.expected(p.period).find((x) => x.id === e.itemId);
  const done = e.resolution;
  const history = [
    { when: dayMonth(r.loaded.on, lang), what: t("swRecon.excHistLoaded",
      { who: whoIs(data, r.loaded.by),
      file: r.loaded.file }) },
    ...(done === null ? [] : [{ when: dayMonth(done.on, lang),
      what: done.auto !== undefined
        ? t("swRecon.excHistRule",
          { word: data.recon.resolutionWord[done.kind] })
        : t("swRecon.excHistBy", { word:
          data.recon.resolutionWord[done.kind],
        who: whoIs(data, done.by) }) }]),
  ];
  const person = item?.employeeId == null ? undefined
    : { id: item.employeeId, name: item.name };
  return (
    <div className={s.page}>
      <PageHead title={e.title} lede={mask(e.why)} back={back}
        face={person === undefined ? undefined
          : <Avatar id={person.id} name={person.name} size={40} />}
        meta={person === undefined ? undefined
          : <PersonMeta id={person.id} name={person.name} />}
        state={done === null ? { word: t("swRecon.excOpen"),
          tone: "warning" }
          : { word: data.recon.resolutionWord[done.kind],
            tone: "success" }} />
      <div className={s.split}>
        <div className={s.stack}>
          <Card informational as="section" pad="md" className={s.stack}
            ariaLabel={e.title}>
            <Facts items={[
              { label: t("swRecon.excWhatItIs"),
                value: data.recon.classWord[e.klass] },
              { label: t("swRecon.excSince"), value: dayMonth(e.since, lang) },
              { label: t("swRecon.excSuggested"), value: e.proposal.label },
              ...(line === undefined ? [] : [
                { label: t("swRecon.excBankLine"),
                  value: `${line.narrative}, ` +
                  `${dayMonth(line.date, lang)}` },
                { label: t("swRecon.excBankRef"), value: line.reference },
                ...(line.iban === null ? [] : [{ label: t("swRecon.excAccount"),
                  value: data.recon.maskIban(line.iban) }]),
              ]),
              ...(item === undefined ? [] : [
                { label: t("swRecon.excPayroll"),
                  value: `${item.name}, ${item.source}` },
                { label: t("swRecon.excExpected"),
                  value: <Money value={item.amount} /> },
              ]),
            ]} />
          </Card>
          <MatchByHand e={e} period={p.period} />
          <Draft key={e.id + String(done === null)} e={e}
            period={p.period} />
          <p className={s.note}>{t("swRecon.excReissueNote")}{" "}
            <a href={hrefOf("pay-run", "fix")}>
              {t("swRecon.excReissueLink")}</a>.</p>
        </div>
        <aside className={s.stack} aria-label={t("tpl.summary")}>
          <StatTile flat label={t("swRecon.excDifference")}
            value={<Money value={e.difference} size="lg" signed />} />
          <StatTile flat label={t("swRecon.excKind")}
            value={data.recon.classWord[e.klass]} />
          <Card as="section" pad="md" container
            ariaLabel={t("tpl.next")}>
            {done === null ? <p className={s.note}>{mask(e.proposal.reason)}
              </p> : <p className={s.note}>{t("swRecon.excSettledNext")}</p>}
            <div className={s.acts}><Actions e={e} period={p.period} /></div>
          </Card>
          <Card informational as="section" pad="md"
              ariaLabel={t("tpl.history")}>
            <SectionHeader level={2} title={t("tpl.history")} />
            <ol className={s.hist}>
              {history.map((x, i) => (
                <li key={i}>
                  <span>{x.what}</span>
                  <small>{x.when}</small>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
    </div>
  );
}

/** Label and value rows of the record's facts, masked while hidden. */
function Facts(p: { items: { label: string; value: ReactNode }[] }) {
  const mask = useMaskText();
  return (
    <dl className={s.facts}>
      {p.items.map((x) => (
        <div key={x.label}>
          <dt>{x.label}</dt>
          <dd>{maskNode(mask, x.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
