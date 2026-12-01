import {
  useEffect,
  useReducer,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { buttonClass } from "../ui/Button";
import {
  DEMO_EXPIRES_SECONDS,
  DEMO_PHONE,
  DEMO_RESEND_SECONDS,
  demoCheck,
  demoCode,
  demoLastCode,
  demoSend,
  type DemoCheck,
} from "./sms-demo";
import { smsText } from "./sms-strings";
import {
  canCheck,
  canSend,
  enteredCode,
  initialSms,
  isTicking,
  smsReducer,
  SMS_DIGITS,
} from "./sms-state";
import s from "./SmsCodeStep.module.css";

/** A uniform number in [0, 1) from the browser's secure source. */
const randomUnit = (): number =>
  (globalThis.crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;

const newId = (): string => globalThis.crypto.randomUUID();

/** Maps the demo's answer to the reducer's outcome. */
const outcomeOf = (r: DemoCheck): "ok" | "wrong" | "locked" | "expired" =>
  r === "none" ? "expired" : r;

/**
 * The second sign-in step, shown only when the company switch is on.
 * Send a code, type it into six boxes, check it. Demo only: the code is
 * shown in the "Demo SMS connector" panel, never sent anywhere.
 */
export function SmsCodeStep(p: { onVerified(): void; onBack(): void }) {
  const { lang } = useLocale();
  const say = (key: Parameters<typeof smsText>[1],
    vars?: Record<string, string | number>) => smsText(lang, key, vars);
  const [st, dispatch] = useReducer(smsReducer, initialSms);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const done = useRef(false);
  const ticking = isTicking(st);

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  useEffect(() => {
    if (st.phase !== "passed" || done.current) return;
    done.current = true;
    p.onVerified();
  }, [st.phase, p]);

  const send = () => {
    dispatch({ type: "send" });
    if (!canSend(st)) return;
    const challengeId = newId();
    demoSend(DEMO_PHONE, challengeId, demoCode(randomUnit));
    dispatch({ type: "sent", challengeId, sentTo: DEMO_PHONE,
      resendAfterSeconds: DEMO_RESEND_SECONDS,
      expiresInSeconds: DEMO_EXPIRES_SECONDS });
    boxes.current[0]?.focus();
  };

  const check = () => {
    if (!canCheck(st)) return;
    dispatch({ type: "check" });
    const r = demoCheck(DEMO_PHONE, st.challengeId ?? "", enteredCode(st));
    dispatch({ type: "checked", outcome: outcomeOf(r.outcome),
      attemptsLeft: r.attemptsLeft });
  };

  const typeAt = (i: number) => (e: ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: "digit", index: i, value: e.target.value });
    if (/\d/.test(e.target.value) && i < SMS_DIGITS - 1) {
      boxes.current[i + 1]?.focus();
    }
  };

  const keyAt = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && st.digits[i] === "" && i > 0) {
      boxes.current[i - 1]?.focus();
    }
    if (e.key === "Enter" && canCheck(st)) {
      e.preventDefault();
      check();
    }
  };

  const pasteAt = (e: ClipboardEvent<HTMLInputElement>) => {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "")
      .slice(0, SMS_DIGITS);
    if (digits.length === 0) return;
    e.preventDefault();
    [...digits].forEach((value, index) =>
      dispatch({ type: "digit", index, value }));
    boxes.current[Math.min(digits.length, SMS_DIGITS) - 1]?.focus();
  };

  const sendLabel = st.phase === "idle" ? say("sms.send")
    : st.resendIn > 0 ? say("sms.resendIn", { s: st.resendIn })
      : say("sms.resend");
  const feedback = st.error === null ? "" : st.error === "wrong"
    ? say("sms.wrong", { left: st.attemptsLeft })
    : st.error === "expired" ? say("sms.expired")
      : st.error === "locked" ? say("sms.locked")
        : st.error === "resend-soon" ? say("sms.resendSoon")
          : say("sms.sendFailed");
  const code = st.sentTo === null ? null : demoLastCode(DEMO_PHONE);
  const live = st.phase === "sent" && !st.spent;

  return (
    <section aria-labelledby="sms-step-title" className={s.step}>
      <h2 id="sms-step-title" className={s.title}>
        {say("sms.stepTitle")}</h2>
      <p className={s.lede}>{say("sms.stepLede")}</p>
      <div className={s.row}>
        <button type="button" className={buttonClass("secondary")}
          disabled={!canSend(st)} onClick={send}>{sendLabel}</button>
        {st.sentTo !== null && (
          <p className={s.muted}>{say("sms.sentTo", { to: st.sentTo })}</p>)}
      </div>
      <div role="group" aria-label={say("sms.stepTitle")} className={s.boxes}>
        {st.digits.map((d, i) => (
          <input key={i} ref={(el) => { boxes.current[i] = el; }}
            className={s.box} inputMode="numeric" type="text"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={say("sms.digit", { n: i + 1 })} value={d}
            disabled={!live} onChange={typeAt(i)} onKeyDown={keyAt(i)}
            onPaste={pasteAt} />
        ))}
      </div>
      <p role="status" aria-live="polite" className={s.feedback}>
        {feedback}</p>
      <div className={s.row}>
        <button type="button" className={buttonClass("primary")}
          disabled={!canCheck(st)} onClick={check}>
          {say("sms.check")}</button>
        <button type="button" className={buttonClass("quiet")}
          onClick={p.onBack}>{say("sms.back")}</button>
      </div>
      {st.sentTo !== null && (
        <aside aria-labelledby="sms-demo-head" className={s.demo}
          data-demo="">
          <h3 id="sms-demo-head" className={s.demoHead}>
            {say("sms.demoHead")}</h3>
          <p className={s.muted}>{say("sms.demoNote")}</p>
          {code !== null && (
            <p className={s.code}>{say("sms.demoCode", { to: DEMO_PHONE,
              code })}</p>)}
        </aside>
      )}
    </section>
  );
}
