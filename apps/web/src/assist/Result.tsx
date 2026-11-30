import type { Fils } from "@payroll/engine";
import type { AiRecordRef, AiResponse, GuardCode } from "@payroll/ai";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { RowChevron, RowLink } from "../ui/RowLink";
import { SHOW, type Ctx } from "./answer-types";
import type { AssistantTurn } from "./ai/contract";
import { ROLE_WORD, ruleById, type Rule } from "./rules";
import { useSay, type Say, type WordKey } from "./words";
import s from "./assist.module.css";

/** One turn: an answer, a refusal, no match, or a guard stop. */
export function Result(p: { turn: AssistantTurn; ctx: Ctx;
  onAsk(q: string): void }) {
  const r = p.turn.response;
  return r.path.kind === "rules" ? <Given turn={p.turn} />
    : r.path.kind === "guard"
      ? <Stopped response={r} code={r.path.code} />
      : <Missed turn={p.turn} onAsk={p.onAsk} />;
}

function Given(p: { turn: AssistantTurn }) {
  const { lang } = useLocale();
  const say = useSay();
  const mask = useMaskText();
  const r = p.turn.response;
  const rule = r.path.kind === "rules" ? ruleById(r.path.ruleId) : undefined;
  return (
    <section className={s.card} aria-labelledby="assist-answer">
      <h2 id="assist-answer" className={s.h}>{say("a.answer")}</h2>
      {r.lines.map((l, i) => l.kind === "text"
        ? <p key={i} className={s.answer}>{mask(l.text)}</p>
        : <p key={i} className={s.answer}><span>{l.label}: </span>
          <Money value={l.fils as Fils} size="lg" /></p>)}
      {rule !== undefined && (
        <p className={s.rule} data-testid="assist-rule">
          {say("a.ruleLine", { id: rule.id, text: rule.text[lang === "ar"
            ? 1 : 0] })}</p>)}
      <Records records={r.records} />
      <Used response={r} />
    </section>
  );
}

function Records(p: { records: AiRecordRef[] }) {
  const say = useSay();
  const mask = useMaskText();
  const { records } = p;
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

const PATH_WORD: Record<AiResponse["path"]["kind"], WordKey> = {
  rules: "ai.path.rules", denied: "ai.path.denied", none: "ai.path.none",
  guard: "ai.path.guard",
};

const guardKey = (c: GuardCode): WordKey => `ai.guard.${c}`;

/** The 'Rules used' button and its drawer: every outcome has one. */
function Used(p: { response: AiResponse }) {
  const [open, setOpen] = useState(false);
  const say = useSay();
  return (
    <>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{say("ai.rulesUsed")}</button>
      </div>
      <Explain open={open} onClose={() => setOpen(false)}
        response={p.response} />
    </>
  );
}

function RuleFacts(p: { rule: Rule; say: Say; i: 0 | 1 }) {
  const { rule, say, i } = p;
  return (
    <>
      <p><span className={s.id}>{rule.id}</span></p>
      <p>{rule.text[i]}</p>
      <p className={s.muted}>{say("d.reads")}: {rule.reads[i]}</p>
      <p className={s.muted}>{say("d.who")}: {rule.who.map((w) =>
        ROLE_WORD[w][i]).join(", ")}</p>
    </>
  );
}

function Explain(p: { open: boolean; onClose(): void;
  response: AiResponse }) {
  const { lang } = useLocale();
  const say = useSay();
  const i = lang === "ar" ? 1 : 0;
  const r = p.response;
  const g = r.guard;
  const rule = r.path.kind === "rules" || r.path.kind === "denied"
    ? ruleById(r.path.ruleId) : undefined;
  return (
    <Drawer open={p.open} onClose={p.onClose} title={say("ai.rulesUsed")}
      lede={say("ai.lede")}>
      <div data-testid="assist-rules-used">
        <section className={s.drawerBlock} data-testid="assist-provider">
          <h3 className={s.h}>{say("ai.by.head")}</h3>
          <p><strong>{r.provider.label[lang]}</strong></p>
          <p>{say("ai.by.text")}</p>
        </section>
        <section className={s.drawerBlock} data-testid="assist-path">
          <h3 className={s.h}>{say("ai.path.head")}</h3>
          <p><strong>{say(PATH_WORD[r.path.kind])}</strong></p>
          {r.path.kind === "guard" && <p>{say(guardKey(r.path.code))}</p>}
          {rule !== undefined && <RuleFacts rule={rule} say={say} i={i} />}
          {r.path.kind === "rules" && (
            <p className={s.muted}>{say("d.matched",
              { score: r.path.score })}</p>)}
        </section>
        <section className={s.drawerBlock} data-testid="assist-guards">
          <h3 className={s.h}>{say("ai.g.head")}</h3>
          <ul className={s.list}>
            <li>{say("ai.g.seat", { seat: ROLE_WORD[g.seat][i] })}</li>
            <li>{say(g.switchOn ? "ai.g.on" : "ai.g.off")}</li>
            <li>{say("ai.g.removed", { count: g.redactionTotal })}</li>
            <li>{say(g.masked ? "ai.g.maskedYes" : "ai.g.maskedNo")}</li>
            {(g.payBlocked || (r.path.kind === "denied" &&
              r.path.why === "pay-it")) && <li>{say("ai.g.pay")}</li>}
          </ul>
          {r.steps.length > 0 && (<>
            <h3 className={s.h}>{say("d.steps")}</h3>
            <ol className={s.list}>
              {r.steps.map((t) => <li key={t}>{t}</li>)}
            </ol></>)}
        </section>
      </div>
    </Drawer>
  );
}

function Stopped(p: { response: AiResponse; code: GuardCode }) {
  const say = useSay();
  return (
    <section className={s.card} aria-labelledby="assist-stop">
      <h2 id="assist-stop" className={s.h}>{say("ai.path.guard")}</h2>
      <p data-testid="assist-guard">{say(guardKey(p.code))}</p>
      <div className={s.actions}>
        {p.code === "switched-off" && (
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("assist", "rules")}>{say("ai.guard.open")}</a>)}
      </div>
      <Used response={p.response} />
    </section>
  );
}

function Missed(p: { turn: AssistantTurn; onAsk(q: string): void }) {
  const { lang } = useLocale();
  const say = useSay();
  const i = lang === "ar" ? 1 : 0;
  const r = p.turn.response;
  const o = p.turn.outcome;
  const denied = r.path.kind === "denied" ? r.path : null;
  const rule = denied === null ? undefined : ruleById(denied.ruleId);
  const nearest = r.nearest.map((id) => ruleById(id))
    .filter((x): x is Rule => x !== undefined);
  return (
    <section className={s.card} aria-labelledby="assist-miss">
      <h2 id="assist-miss" className={s.h}>{denied !== null
        ? say("x.title") : say("n.title")}</h2>
      {denied !== null ? (
        <p>{rule === undefined ? "" : say("x.body", { id: rule.id,
          who: rule.who.map((w) => ROLE_WORD[w][i]).join(", ") })}
        {denied.why === "pay-it" ? ` ${say("x.pay")}` : ""}</p>)
        : <p>{say("n.body")}</p>}
      <h3 className={s.h}>{say("n.nearest")}</h3>
      <ul className={s.chips}>
        {nearest.map((n) => (
          <li key={n.id}>
            <button type="button" className={s.chip} onClick={() =>
              p.onAsk(n.examples[lang][0] ?? "")}>
              {n.examples[lang][0]}</button>
          </li>))}
      </ul>
      <div className={s.actions}>
        {o !== null && o.kind === "none" && o.finder && (
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("reports", "ask")}>{say("n.finder")}</a>)}
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("assist", "rules")}>{say("a.rulesLink")}</a>
      </div>
      <Used response={r} />
    </section>
  );
}
