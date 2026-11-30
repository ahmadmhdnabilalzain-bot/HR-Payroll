import type { Prepared } from "@payroll/engine";
import { PASSWORD_RULE_WORDS } from "@payroll/engine";
import type { Msg } from "./useMsg";
import l from "../ledger/ledger.module.css";
import x from "./messaging.module.css";

/**
 * The payslip bot as the person would see it on their phone: what they
 * asked, then the message. The password is never printed: only the
 * rule, in words, so the person can work it out themselves.
 */
export function Bot(p: { o: Msg; prepared: Prepared; asked: boolean }) {
  const { say, lang } = p.o;
  const m = p.prepared;
  const rule = m.passwordRule === null ? null
    : PASSWORD_RULE_WORDS[m.passwordRule][lang];
  return (
    <section className={l.card} aria-label={say("b.title")}>
      <h2 className={l.h2}>{say("b.title")}</h2>
      <p className={l.note}>{say("c.demo")}</p>
      <div className={x.phone} role="log" aria-label={say("b.preview")}>
        {p.asked && (
          <p className={`${x.bubble} ${x.mine}`}>
            <span className={x.from}>{say("b.you")}</span>
            {say("b.say")}
          </p>)}
        <p className={`${x.bubble} ${x.theirs}`} data-testid="bot-message">
          <span className={x.from}>{say("b.bot")}</span>
          {m.body[lang]}
        </p>
      </div>
      {m.link !== null && (
        <dl className={l.sums}>
          <div><dt>{say("b.file")}</dt>
            <dd className={l.mono} data-testid="bot-file">{m.link}</dd></div>
        </dl>)}
      {m.link !== null && <p className={l.note}>{say("b.fileHelp")}</p>}
      {rule !== null && (
        <>
          <h3 className={x.h3}>{say("b.pwTitle")}</h3>
          <p className={l.note} data-testid="bot-rule">
            {say("b.pwText", { rule })}</p>
        </>)}
      <p className={l.note}>{say("b.noAmount")}</p>
    </section>
  );
}
