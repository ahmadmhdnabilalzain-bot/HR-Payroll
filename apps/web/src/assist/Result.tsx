import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { RowChevron, RowLink } from "../ui/RowLink";
import { SHOW, type Answer, type Ctx } from "./answer-types";
import type { Outcome } from "./respond";
import { ROLE_WORD, type Rule } from "./rules";
import { useSay } from "./words";
import s from "./assist.module.css";

/** The outcome of a question: an answer, a refusal, or no match. */
export function Result(p: { outcome: Outcome; ctx: Ctx;
  onAsk(q: string): void }) {
  const o = p.outcome;
  if (o.kind === "answer") return <Given outcome={o} ctx={p.ctx} />;
  return <Missed outcome={o} ctx={p.ctx} onAsk={p.onAsk} />;
}

function Given(p: { outcome: Extract<Outcome, { kind: "answer" }>;
  ctx: Ctx }) {
  const { lang } = useLocale();
  const say = useSay();
  const mask = useMaskText();
  const [open, setOpen] = useState(false);
  const { rule, answer } = p.outcome;
  return (
    <section className={s.card} aria-labelledby="assist-answer">
      <h2 id="assist-answer" className={s.h}>{say("a.answer")}</h2>
      {answer.lines.map((l, i) => l.kind === "text"
        ? <p key={i} className={s.answer}>{mask(l.text)}</p>
        : <p key={i} className={s.answer}><span>{l.label}: </span>
          <Money value={l.value} size="lg" /></p>)}
      <p className={s.rule} data-testid="assist-rule">
        {say("a.ruleLine", { id: rule.id, text: rule.text[lang === "ar"
          ? 1 : 0] })}</p>
      <Records answer={answer} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{say("a.why")}</button>
      </div>
      <Explain open={open} onClose={() => setOpen(false)} rule={rule}
        answer={answer} score={p.outcome.score} />
    </section>
  );
}

function Records(p: { answer: Answer }) {
  const say = useSay();
  const mask = useMaskText();
  const { records } = p.answer;
  return (
    <div>
      <h3 className={s.h}>{say("a.records")}</h3>
      {records.length === 0 ? <p className={s.muted}>{say("a.noRecords")}
      </p> : (
        <ul className={s.records}>
          {records.slice(0, SHOW).map((r) => (
            <li key={`${r.href}${r.label}`}>
              <RowLink href={r.href} className={s.record}>
                <span>{r.label}{r.detail === undefined ? null : (
                  <span className={s.recordDetail}>{" "}
                    {mask(r.detail)}</span>)}</span>
                <RowChevron />
              </RowLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Explain(p: { open: boolean; onClose(): void; rule: Rule;
  answer: Answer; score: number }) {
  const { lang } = useLocale();
  const say = useSay();
  const i = lang === "ar" ? 1 : 0;
  return (
    <Drawer open={p.open} onClose={p.onClose} title={say("d.title")}
      lede={say("d.lede", { id: p.rule.id })}>
      <h3 className={s.h}>{say("d.rule")}</h3>
      <p>{p.rule.text[i]}</p>
      <h3 className={s.h}>{say("d.reads")}</h3>
      <p>{p.rule.reads[i]}</p>
      <h3 className={s.h}>{say("d.who")}</h3>
      <p>{p.rule.who.map((r) => ROLE_WORD[r][i]).join(", ")}</p>
      <h3 className={s.h}>{say("d.steps")}</h3>
      <ol className={s.list}>
        <li>{say("d.matched", { score: p.score })}</li>
        {p.answer.steps.map((t) => <li key={t}>{t}</li>)}
      </ol>
    </Drawer>
  );
}

function Missed(p: { outcome: Exclude<Outcome, { kind: "answer" }>;
  ctx: Ctx; onAsk(q: string): void }) {
  const { lang } = useLocale();
  const say = useSay();
  const i = lang === "ar" ? 1 : 0;
  const o = p.outcome;
  return (
    <section className={s.card} aria-labelledby="assist-miss">
      <h2 id="assist-miss" className={s.h}>{o.kind === "denied"
        ? say("x.title") : say("n.title")}</h2>
      {o.kind === "denied" ? (
        <p>{say("x.body", { id: o.rule.id, who: o.rule.who.map((r) =>
          ROLE_WORD[r][i]).join(", ") })}{o.pay ? ` ${say("x.pay")}` : ""}
        </p>) : <p>{say("n.body")}</p>}
      <h3 className={s.h}>{say("n.nearest")}</h3>
      <ul className={s.chips}>
        {o.nearest.map((r) => (
          <li key={r.id}>
            <button type="button" className={s.chip} onClick={() =>
              p.onAsk(r.examples[lang][0] ?? "")}>
              {r.examples[lang][0]}</button>
          </li>))}
      </ul>
      <div className={s.actions}>
        {o.kind === "none" && o.finder && (
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("reports", "ask")}>{say("n.finder")}</a>)}
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("assist", "rules")}>{say("a.rulesLink")}</a>
      </div>
    </section>
  );
}
