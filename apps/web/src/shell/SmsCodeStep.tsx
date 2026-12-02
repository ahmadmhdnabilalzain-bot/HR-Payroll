import { useEffect, useRef, type ChangeEvent, type ClipboardEvent,
  type KeyboardEvent } from "react";
import type { EnCatalog } from "../i18n/en";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import { isDemoBuild } from "../config";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import {
  DEMO_PHONE,
  checkDemoCode,
  demoCode,
  demoLastCode,
  type DemoCheck,
} from "./sms-demo";
import {
  canCheck,
  canSend,
  enteredCode,
  isTicking,
  SMS_DIGITS,
} from "./sms-state";
import s from "./SmsCodeStep.module.css";

type Key = keyof EnCatalog["secSignCode"];

/** A uniform number in [0, 1) from the browser's secure source. */
const randomUnit = (): number =>
  (globalThis.crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;

const newId = (): string => globalThis.crypto.randomUUID();

/** Maps the demo's answer to the reducer's outcome. */
const outcomeOf = (r: DemoCheck): "ok" | "wrong" | "locked" | "expired" =>
  r === "none" ? "expired" : r;

/**
 * The second sign-in step, shown only when the Feature switches setting
 * for it is on. Send a code, type it into six boxes, check it. The step
 * and the code live in the demo store (signInCode); this page reads and
 * sends only. Demo only: the code is shown in the "Demo SMS connector"
 * panel, never sent anywhere.
 */
export function SmsCodeStep(p: { onVerified(): void; onBack(): void }) {
  const { t } = useLocale();
  const say = (key: Key, vars?: Record<string, string | number>) =>
    t(`secSignCode.${key}`, vars);
  const { state, dispatch } = useDemo();
  const sc = state.signInCode;
  const st = sc.step;
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const done = useRef(false);
  const ticking = isTicking(st);

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => dispatch({ type: "signin-code-tick" }),
      1000);
    return () => clearInterval(id);
  }, [ticking, dispatch]);

  useEffect(() => {
    if (st.phase !== "passed" || done.current) return;
    done.current = true;
    p.onVerified();
  }, [st.phase, p]);

  const send = () => {
    if (!canSend(st)) return;
    dispatch({ type: "signin-code-send", challengeId: newId(),
      code: demoCode(randomUnit), sentTo: DEMO_PHONE });
    boxes.current[0]?.focus();
  };

  const check = () => {
    if (!canCheck(st)) return;
    const r = checkDemoCode(sc.code, st.challengeId ?? "", enteredCode(st));
    dispatch({ type: "signin-code-checked", outcome: outcomeOf(r.outcome),
      attemptsLeft: r.attemptsLeft, code: r.next });
  };

  const typeAt = (i: number) => (e: ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: "signin-code-digit", index: i, value: e.target.value });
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
      dispatch({ type: "signin-code-digit", index, value }));
    boxes.current[Math.min(digits.length, SMS_DIGITS) - 1]?.focus();
  };

  const sendLabel = st.phase === "idle" ? say("send")
    : st.resendIn > 0 ? say("resendIn", { s: st.resendIn })
      : say("resend");
  const feedback = st.error === null ? "" : st.error === "wrong"
    ? say("wrong", { tries: st.attemptsLeft })
    : st.error === "expired" ? say("expired")
      : st.error === "locked" ? say("locked")
        : st.error === "resend-soon" ? say("resendSoon")
          : say("sendFailed");
  const code = st.sentTo === null ? null : demoLastCode(sc.code);
  // The demo connector's panel: the demo build only. A live build sends
  // a code by text message and shows none here.
  const demo = isDemoBuild();
  const live = st.phase === "sent" && !st.spent;

  return (
    <Card as="section" labelledBy="sms-step-title" pad="lg">
      <div className={s.step}>
        <h2 id="sms-step-title" className={s.title}>
          {say("stepTitle")}</h2>
        <p className={s.lede}>{say("stepLede")}</p>
        <div className={s.row}>
          <button type="button" className={buttonClass("secondary")}
            disabled={!canSend(st)} onClick={send}>{sendLabel}</button>
          {st.sentTo !== null && (
            <p className={s.muted}>{say("sentTo", { to: st.sentTo })}</p>)}
        </div>
        <div role="group" aria-label={say("stepTitle")} className={s.boxes}>
          {st.digits.map((d, i) => (
            <input key={i} ref={(el) => { boxes.current[i] = el; }}
              className={s.box} inputMode="numeric" type="text"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={say("digit", { n: i + 1 })} value={d}
              disabled={!live} onChange={typeAt(i)} onKeyDown={keyAt(i)}
              onPaste={pasteAt} />
          ))}
        </div>
        <p role="status" aria-live="polite" className={s.feedback}>
          {feedback}</p>
        <div className={s.row}>
          <button type="button" className={buttonClass("primary")}
            disabled={!canCheck(st)} onClick={check}>
            {say("check")}</button>
          <button type="button" className={buttonClass("quiet")}
            onClick={p.onBack}>{say("back")}</button>
        </div>
        {st.sentTo !== null && demo && (
          <aside aria-labelledby="sms-demo-head" className={s.demo}
            data-demo="">
            <h3 id="sms-demo-head" className={s.demoHead}>
              {say("demoHead")}</h3>
            <p className={s.muted}>{say("demoNote")}</p>
            {code !== null && (
              <p className={s.code}>{say("demoCode", { to: DEMO_PHONE,
                code })}</p>)}
          </aside>
        )}
      </div>
    </Card>
  );
}
