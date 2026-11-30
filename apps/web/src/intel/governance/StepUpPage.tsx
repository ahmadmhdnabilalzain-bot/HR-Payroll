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
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { Empty, StatusPill } from "../../ui/templates";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { stepItemId } from "./ids";
import { stepRequests, type StepReq } from "./model";
import s from "./gov.module.css";

const STAGE_WORD: Record<StepReq["stage"], string> = {
  waiting: "Waiting for sign-off", confirm: "Waiting for the second device",
  done: "Confirmed", declined: "Declined" };

/**
 * `#/intel/step-up[/<request>]`: money that moves to a new place or
 * outside the run needs a second person and the second person's own
 * device (spec 2). The list, the new request, and each request's steps.
 * The out-of-band code is simulated in the demo and says so.
 */
export function StepUpPage(p: { id?: string | undefined }) {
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
    <GovPage id="step-h" title="Step-up approval"
      state={open > 0 ? { word: `${String(open)} open`, tone: "warning" }
        : { word: "None open", tone: "success" }}
      lede="A new salary account or an urgent payment needs a second
        person and a code on that person's own phone. Asking for it by
        phone, message or video is never enough."
      back={{ label: "Governance", href: govHref() }}>
      <Strip items={[["Open", open], ["Closed", all.length - open]]} />
      <p className={s.note}>{OUTSIDE_NOTE}</p>
      {p.id === undefined && canAct(v, "stepup") && <NewRequest />}
      <Block id="step-list" title={p.id === undefined ? "Requests"
        : "This request"}>
        {shown.length === 0 ? <Empty compact title="No requests yet" />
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
  const { lang } = useLocale();
  const mask = useMaskText();
  const r = p.r;
  const name = (id: string): string => data.employee(id).name.en;
  const what = r.draft.kind === "iban-change"
    ? `A new salary account ending ${r.draft.newIban.slice(-4)}.`
    : `A payment of AED ${r.draft.amount.toLocaleString("en-US")}.00 ` +
      "outside the run.";
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={itemHref("gov", stepItemId(r.id))}>
            {STEP_KIND_WORD[r.draft.kind]} for {name(r.draft.personId)}</a>
        </h3>
        <StatusPill tone={r.stage === "done" ? "done" : r.stage ===
          "declined" ? "stop" : "warn"}>{STAGE_WORD[r.stage]}</StatusPill>
      </div>
      <p className={s.muted}>{mask(what)} Asked by {name(r.makerId)} on{" "}
        {formatDate(r.raisedOn, lang)}. {outsideApp(r.draft.channel)
          ? "The instruction came from outside the app." : ""}</p>
      {r.effective !== null && (
        <p>Applies from {formatDate(r.effective.date, lang)}.{" "}
          {r.effective.why}</p>)}
      {r.stage === "done" && r.draft.kind === "off-cycle" && (
        <p>Signed off. Pay it by the normal route: nothing was paid from
          here.</p>)}
      <RequestActions requestId={r.id} />
    </li>
  );
}

/** Sign off, decline and the second-device sheet for one request. */
export function RequestActions(p: { requestId: string }) {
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
              verdict: "approve" }, "Signed off. The second device is " +
              "next.")}>Sign off</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => run({ kind: "step-decide", requestId: r.id,
              verdict: "decline" }, "Declined.")}>Decline</button>
        </div>
      );
    }
    return (
      <div className={s.row}>
        <span className={s.muted}>{r.blockedWhy ?? (r.checkerId === null
          ? "Nobody can decide this." : `Waiting for ${name(r.checkerId)
          }. Nobody signs their own request.`)}</span>
        {canAct(v, "stepup") && r.makerId === v.me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "gov-unlog", seq: r.seq })}>
            Take it back</button>)}
      </div>
    );
  }
  if (r.stage === "confirm") {
    if (!mineToDecide) {
      return <p className={s.muted}>Signed off. The approver confirms on
        their own device next.</p>;
    }
    const shown = demoCode(r.id, v.me);
    const handle = demoStepUpPort.challenge(r.id, v.me).handle;
    const check = (): void => {
      if (!demoStepUpPort.verify(handle, code)) { setBad(true); return; }
      setBad(false);
      run({ kind: "step-confirm", requestId: r.id },
        "Confirmed on the second device (demo code).");
    };
    return (
      <form className={s.sheet} aria-label="Second device confirmation"
        onSubmit={(e) => { e.preventDefault(); check(); }}>
        <strong>Confirm on your own phone</strong>
        <p className={s.muted}>{STEP_DEMO_NOTE}</p>
        <div className={s.device} aria-label="Your phone (simulated)">
          <span className={s.muted}>Your phone shows</span>
          <span className={s.code} data-testid="device-code">
            {shown.slice(0, 3)} {shown.slice(3)}</span>
        </div>
        <label className={s.field} htmlFor={`${id}-c`}>
          <span>Type the code from your phone</span>
          <input id={`${id}-c`} className={s.input} inputMode="numeric"
            autoComplete="one-time-code" value={code} aria-invalid={bad}
            onChange={(e) => setCode(e.target.value)} />
        </label>
        {bad && <p className={s.error} role="alert">That code does not
          match. Nothing was confirmed.</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            Confirm</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => r.decideSeq !== null && dispatch({
              type: "gov-unlog", seq: r.decideSeq })}>
            Take my sign-off back</button>
        </div>
      </form>
    );
  }
  return (r.stage === "declined" && r.decideSeq !== null &&
    canAct(v, "stepup") && r.decidedBy === v.me) ? (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => dispatch({ type: "gov-unlog", seq: r.decideSeq! })}>
        Take the decision back</button>
    </div>) : null;
}

function NewRequest() {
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
      if (person === "") return "Pick the person it is for.";
      if (reason.trim().length < 10) return "Give the reason in a line " +
        "(10 characters or more).";
      if (kind === "off-cycle") {
        const n = Number(amount);
        return Number.isInteger(n) && n > 0 ? null
          : "Give the amount in whole dirhams.";
      }
      if (!ibanValid(iban)) return "That is not a valid account number. " +
        "It starts with AE and has 23 characters.";
      const cur = data.governance.currentIban(person);
      if (cur === null) return "This person has no account on file. " +
        "First entry stays in the pay run's bank details fix.";
      if (!ibanValid(cur)) return "The account on file already fails its " +
        "check, so it cannot receive money. Correct it in the pay run's " +
        "bank details fix.";
      return needsStepUp(cur, iban) ? null : "That is the account already " +
        "on file.";
    })();
    setErr(why);
    if (why !== null) return;
    run({ kind: "step-raise", draft: { kind, personId: person,
      makerRole: v.role === "gm" ? "gm" : "hr", channel,
      reason: reason.trim(), newIban: kind === "iban-change"
        ? cleanIban(iban) : "", amount: kind === "off-cycle"
        ? Number(amount) : 0 } }, "Request raised. The other approver is " +
      "next.");
    setReason("");
    setIban("");
    setAmount("");
  };
  return (
    <Block id="step-new" title="Ask for a step-up approval">
      <form className={s.form} aria-label="New step-up request"
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label className={s.field} htmlFor={`${id}-k`}>
          <span>What is it</span>
          <select id={`${id}-k`} className={s.input} value={kind}
            onChange={(e) => setKind(e.target.value as StepKind)}>
            <option value="iban-change">{STEP_KIND_WORD["iban-change"]}
            </option>
            <option value="off-cycle">{STEP_KIND_WORD["off-cycle"]}
            </option>
          </select>
        </label>
        <label className={s.field} htmlFor={`${id}-p`}>
          <span>Who is it for</span>
          <select id={`${id}-p`} className={s.input} value={person}
            onChange={(e) => setPerson(e.target.value)}>
            <option value="">Choose a person</option>
            {people.map((e) => <option key={e.id} value={e.id}>
              {e.name.en}</option>)}
          </select>
        </label>
        {kind === "iban-change" ? (
          <div className={s.field}>
            <label htmlFor={`${id}-i`}>New account number (IBAN)</label>
            <input id={`${id}-i`} className={s.input} value={iban}
              autoComplete="off" onChange={(e) => setIban(e.target.value)} />
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setIban(sampleIban(7))}>
                Fill a sample account</button>
              <span className={s.muted}>{iban === "" ? ""
                : maskIbanTail(iban)}</span>
            </span>
          </div>
        ) : (
          <label className={s.field} htmlFor={`${id}-a`}>
            <span>Amount (whole dirhams)</span>
            <input id={`${id}-a`} className={s.input} inputMode="numeric"
              value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
        )}
        <fieldset className={s.field}>
          <legend>How did this reach you</legend>
          {STEP_CHANNELS.map((c) => (
            <label key={c.id} className={s.row}>
              <input type="radio" name={`${id}-ch`} checked={channel === c.id}
                onChange={() => setChannel(c.id)} />{c.label}
            </label>
          ))}
        </fieldset>
        {outsideApp(channel) && <p className={s.note}>{OUTSIDE_NOTE}</p>}
        <label className={s.field} htmlFor={`${id}-r`}>
          <span>Reason</span>
          <textarea id={`${id}-r`} className={`${s.input} ${s.area}`}
            value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            Raise the request</button>
        </div>
      </form>
    </Block>
  );
}
