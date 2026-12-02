import { useId, useState } from "react";
import {
  cleanIban,
  demoCode,
  demoStepUpPort,
  ibanValid,
  maskIbanTail,
  needsStepUp,
  OUTSIDE_NOTE,
  outsideApp,
  sampleIban,
  STEP_CHANNELS,
  STEP_DEMO_NOTE,
  STEP_KIND_WORD,
} from "../../demo/data/governance";
import type { StepChannel, StepKind }
  from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { useMaskText } from "../../ui/mask";
import { Empty, StatusPill } from "../../ui/templates";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { stepItemId } from "./ids";
import { stepRequests, type StepReq } from "./model";
import s from "./gov.module.css";

const STAGE_WORD: Record<StepReq["stage"], MessageKey> = {
  waiting: "swIntelGov.stepStWaiting", confirm: "swIntelGov.stepStConfirm",
  done: "swIntelGov.stepStDone", declined: "swIntelGov.stepStDeclined" };

/**
 * `#/intel/step-up[/<request>]`: money that moves to a new place or
 * outside the run needs a second person and the second person's own
 * device (spec 2). The list, the new request, and each request's steps.
 * The out-of-band code is simulated in the demo and says so.
 */
export function StepUpPage(p: { id?: string | undefined }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "stepup");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const all = stepRequests(data, state);
  const shown = p.id === undefined ? all : all.filter((r) => r.id === p.id);
  if (p.id !== undefined && shown.length === 0) {
    return <NotOpen off={false} />;
  }
  const open = all.filter((r) => r.stage === "waiting" ||
    r.stage === "confirm").length;
  return (
    <GovPage id="step-h" title={t("swIntelGov.stepTitle")}
      state={open > 0 ? { word: t("swW2B.stepOpenN", { n: String(open) }),
        tone: "warning" }
        : { word: t("swW2B.stepNoneOpen"), tone: "success" }}
      lede={t("swIntelGov.stepLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <Strip items={[[t("swIntelGov.stepOpen"), open],
        [t("swIntelGov.stepClosed"), all.length - open]]} />
      <p className={s.note}>{OUTSIDE_NOTE}</p>
      {p.id === undefined && canAct(v, "stepup") && <NewRequest />}
      <Block id="step-list" title={p.id === undefined
        ? t("swIntelGov.stepRequests") : t("swIntelGov.stepThis")}>
        {shown.length === 0 ? <Empty compact
          title={t("swW2B.stepNoReqTitle")} />
          : (
            <ul className={s.list}>
              {shown.map((r) => <Row key={r.id} r={r} />)}
            </ul>)}
      </Block>
      <SceneNote />
    </GovPage>
  );
}

function Row(p: { r: StepReq }) {
  const { data } = useDemo();
  const { lang, t } = useLocale();
  const mask = useMaskText();
  const r = p.r;
  const name = (id: string): string => data.employee(id).name.en;
  const what = r.draft.kind === "iban-change"
    ? t("swIntelGov.stepWhatIban", { tail: r.draft.newIban.slice(-4) })
    : t("swIntelGov.stepWhatPay",
      { amount: r.draft.amount.toLocaleString("en-US") });
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={itemHref("gov", stepItemId(r.id))}>
            {t("swIntelGov.stepKindFor", { kind: STEP_KIND_WORD[r.draft.kind],
              who: name(r.draft.personId) })}</a>
        </h3>
        <StatusPill tone={r.stage === "done" ? "done" : r.stage ===
          "declined" ? "stop" : "warn"}>{t(STAGE_WORD[r.stage])}</StatusPill>
      </div>
      <p className={s.muted}>{mask(what)} {t("swIntelGov.stepAsked", {
        who: name(r.makerId), date: formatDate(r.raisedOn, lang) })}{" "}
        {outsideApp(r.draft.channel) ? t("swIntelGov.stepOutside") : ""}</p>
      {r.stage === "declined" && (
        <DeclineReason reason={r.declineReason} />)}
      {r.effective !== null && (
        <p>{t("swIntelGov.stepApplies", {
          date: formatDate(r.effective.date, lang) })}{" "}
          {r.effective.why}</p>)}
      {r.stage === "done" && r.draft.kind === "off-cycle" && (
        <p>{t("swIntelGov.stepPayNormal")}</p>)}
      <RequestActions requestId={r.id} />
    </li>
  );
}

/** Sign off, decline and the second-device sheet for one request. */
export function RequestActions(p: { requestId: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const run = useGovDo();
  const id = useId();
  const v = viewerOf(data, state);
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const r = stepRequests(data, state).find((x) => x.id === p.requestId);
  if (r === undefined) return null;
  const name = (x: string): string => data.employee(x).name.en;
  const mineToDecide = canAct(v, "stepup") && r.checkerId === v.me &&
    v.me !== r.makerId;
  if (r.stage === "waiting") {
    if (mineToDecide) {
      return (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => run({ kind: "step-decide", requestId: r.id,
              verdict: "approve" }, t("swIntelGov.stepSignToast"))}>
            {t("swIntelGov.signOff")}</button>
          <DeclineControl label={t("swIntelGov.decline")}
            className={`${b.btn} ${b.secondary}`}
            title={t("swIntelGov.stepDeclineTitle", { who: name(
              r.draft.personId) })}
            submitLabel={t("swIntelGov.decline")}
            onDecline={(reason) => run({ kind: "step-decide",
              requestId: r.id, verdict: "decline", reason },
            t("swIntelGov.lawDeclineToast"))} />
        </div>
      );
    }
    return (
      <div className={s.row}>
        <span className={s.muted}>{r.blockedWhy ?? (r.checkerId === null
          ? t("swIntelGov.stepNobody") : t("swIntelGov.stepWaitingFor",
            { who: name(r.checkerId) }))}</span>
        {canAct(v, "stepup") && r.makerId === v.me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "gov-unlog", seq: r.seq })}>
            {t("swIntelGov.fixTakeBack")}</button>)}
      </div>
    );
  }
  if (r.stage === "confirm") {
    if (!mineToDecide) {
      return <p className={s.muted}>{t("swIntelGov.stepApproverNext")}</p>;
    }
    const shown = demoCode(r.id, v.me);
    const handle = demoStepUpPort.challenge(r.id, v.me).handle;
    const check = (): void => {
      if (!demoStepUpPort.verify(handle, code)) { setBad(true); return; }
      setBad(false);
      run({ kind: "step-confirm", requestId: r.id },
        t("swIntelGov.stepConfirmToast"));
    };
    return (
      <form className={s.sheet} aria-label={t("swIntelGov.stepSecondLabel")}
        onSubmit={(e) => { e.preventDefault(); check(); }}>
        <strong>{t("swIntelGov.stepOwnPhone")}</strong>
        <p className={s.muted}>{STEP_DEMO_NOTE}</p>
        <div className={s.device} aria-label={t("swIntelGov.stepPhoneSim")}>
          <span className={s.muted}>{t("swIntelGov.stepPhoneShows")}</span>
          <span className={s.code} data-testid="device-code">
            {shown.slice(0, 3)} {shown.slice(3)}</span>
        </div>
        <label className={s.field} htmlFor={`${id}-c`}>
          <span>{t("swIntelGov.stepTypeCode")}</span>
          <input id={`${id}-c`} className={s.input} inputMode="numeric"
            autoComplete="one-time-code" value={code} aria-invalid={bad}
            onChange={(e) => setCode(e.target.value)} />
        </label>
        {bad && <p className={s.error} role="alert">
          {t("swIntelGov.stepBadCode")}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swIntelGov.stepConfirm")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => r.decideSeq !== null && dispatch({
              type: "gov-unlog", seq: r.decideSeq })}>
            {t("swIntelGov.stepTakeSignoff")}</button>
        </div>
      </form>
    );
  }
  return (r.stage === "declined" && r.decideSeq !== null &&
    canAct(v, "stepup") && r.decidedBy === v.me) ? (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => dispatch({ type: "gov-unlog", seq: r.decideSeq! })}>
        {t("swIntelGov.stepTakeDecision")}</button>
    </div>) : null;
}

function NewRequest() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const run = useGovDo();
  const id = useId();
  const v = viewerOf(data, state);
  const people = data.employees();
  const [kind, setKind] = useState<StepKind>("iban-change");
  const [person, setPerson] = useState("");
  const [iban, setIban] = useState("");
  const [amount, setAmount] = useState("");
  const [channel, setChannel] = useState<StepChannel>("in-app");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const submit = (): void => {
    const why = ((): string | null => {
      if (person === "") return t("swIntelGov.stepErrPerson");
      if (reason.trim().length < 10) return t("swIntelGov.stepErrReason");
      if (kind === "off-cycle") {
        const n = Number(amount);
        return Number.isInteger(n) && n > 0 ? null
          : t("swIntelGov.stepErrAmount");
      }
      if (!ibanValid(iban)) return t("swIntelGov.stepErrIban");
      const cur = data.governance.currentIban(person);
      if (cur === null) return t("swIntelGov.stepErrNoAccount");
      if (!ibanValid(cur)) return t("swIntelGov.stepErrBadOnFile");
      return needsStepUp(cur, iban) ? null : t("swIntelGov.stepErrSame");
    })();
    setErr(why);
    if (why !== null) return;
    run({ kind: "step-raise", draft: { kind, personId: person,
      makerRole: v.role === "gm" ? "gm" : "hr", channel,
      reason: reason.trim(), newIban: kind === "iban-change"
        ? cleanIban(iban) : "", amount: kind === "off-cycle"
        ? Number(amount) : 0 } }, t("swIntelGov.stepRaiseToast"));
    setReason("");
    setIban("");
    setAmount("");
  };
  return (
    <Block id="step-new" title={t("swIntelGov.stepAsk")}>
      <form className={s.form} aria-label={t("swIntelGov.stepNewLabel")}
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label className={s.field} htmlFor={`${id}-k`}>
          <span>{t("swIntelGov.stepWhatIs")}</span>
          <select id={`${id}-k`} className={s.input} value={kind}
            onChange={(e) => setKind(e.target.value as StepKind)}>
            <option value="iban-change">{STEP_KIND_WORD["iban-change"]}
            </option>
            <option value="off-cycle">{STEP_KIND_WORD["off-cycle"]}
            </option>
          </select>
        </label>
        <label className={s.field} htmlFor={`${id}-p`}>
          <span>{t("swIntelGov.stepWhoFor")}</span>
          <select id={`${id}-p`} className={s.input} value={person}
            onChange={(e) => setPerson(e.target.value)}>
            <option value="">{t("swIntelGov.choosePerson")}</option>
            {people.map((e) => <option key={e.id} value={e.id}>
              {e.name.en}</option>)}
          </select>
        </label>
        {kind === "iban-change" ? (
          <div className={s.field}>
            <label htmlFor={`${id}-i`}>
              {t("swIntelGov.stepNewIban")}</label>
            <input id={`${id}-i`} className={s.input} value={iban}
              autoComplete="off" onChange={(e) => setIban(e.target.value)} />
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setIban(sampleIban(7))}>
                {t("swIntelGov.stepFillSample")}</button>
              <span className={s.muted}>{iban === "" ? ""
                : maskIbanTail(iban)}</span>
            </span>
          </div>
        ) : (
          <label className={s.field} htmlFor={`${id}-a`}>
            <span>{t("swIntelGov.stepAmount")}</span>
            <input id={`${id}-a`} className={s.input} inputMode="numeric"
              value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
        )}
        <fieldset className={s.field}>
          <legend>{t("swIntelGov.stepHow")}</legend>
          {STEP_CHANNELS.map((c) => (
            <label key={c.id} className={s.row}>
              <input type="radio" name={`${id}-ch`} checked={channel === c.id}
                onChange={() => setChannel(c.id)} />{c.label}
            </label>
          ))}
        </fieldset>
        {outsideApp(channel) && <p className={s.note}>{OUTSIDE_NOTE}</p>}
        <label className={s.field} htmlFor={`${id}-r`}>
          <span>{t("swIntelGov.reason")}</span>
          <textarea id={`${id}-r`} className={`${s.input} ${s.area}`}
            value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swIntelGov.stepRaise")}</button>
        </div>
      </form>
    </Block>
  );
}
