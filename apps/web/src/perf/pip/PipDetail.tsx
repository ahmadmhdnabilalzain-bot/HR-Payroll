import { DownloadPdf } from "../../pdf";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Outside } from "../../shell/Outside";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { mayAnswer, mayManage, seesPlan, signBlock, type SignStep,
  type Who } from "./rules";
import { CloseForm, GoalForm, ReplyForm, ReviewForm } from "./PipForms";
import { pipStatus, type PipHistory, type PipOutcome, type PipPlan }
  from "./state";
import type { Lang } from "../../i18n/types";
import { pipLetter } from "./pdf";
import s from "./pip.module.css";
import { nameOf, useWho } from "./view";
import { BLOCK, EVENT, fill, OUTCOME, pick, STATUS, SUPPORT, W } from "./words";

/** `#/perf-pip/<id>`: one plan, its goals, reviews, reply, outcome and
 * sign-off, and its history. A seat that may not see it reads it as
 * missing, as a plan that does not exist (see labour/resolve.ts). */
export function PipDetail(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const who = useWho();
  const plan = state.perfPlans.find((x) => String(x.id) === p.id);
  if (plan === undefined || !seesPlan(plan, who)) {
    return <Outside missing />;
  }
  const asOf = data.people.asOf;
  const ctx = { planId: plan.id, who, asOf };
  const live = !state.readOnly && pipStatus(plan) !== "signed";
  const emp = data.employee(plan.employeeId).name[lang];
  const sign = (step: SignStep): void => dispatch({ type: "pip-signoff",
    planId: plan.id, step, by: who.by, role: who.role, at: asOf });
  const answer = (): void => dispatch({ type: "pip-ack", planId: plan.id,
    by: who.by, role: who.role, at: asOf });
  const canManage = live && mayManage(plan, who);
  const canAnswer = live && mayAnswer(plan, who);
  return (
    <div className={t.page}>
      <PageHead title={emp} lede={pick(STATUS[pipStatus(plan)], lang)}
        crumbs={[{ label: pick(W.title, lang),
          href: hrefOf("perf-pip") }]}
        actions={<DownloadPdf doc={() => pipLetter(data, plan, lang)} />} />
      <div className={s.block}>
        {who.role === "employee" && plan.employeeId === who.by &&
          <p className={s.muted}>{pick(W.mine, lang)}</p>}
        <section className={s.section} aria-labelledby="pip-reason">
          <h2 id="pip-reason" className={s.h2}>
            {pick(W.sectReason, lang)}</h2>
          <p className={s.text}>{plan.reason}</p>
          <p className={s.muted}>{pick(W.pdfStart, lang)}:{" "}
            {formatDate(plan.startOn, lang)}</p>
          {plan.support.length > 0 && <>
            <h3 className={s.h2}>{pick(W.sectSupport, lang)}</h3>
            <ul className={s.log}>
              {plan.support.map((k) => <li key={k}>{pick(
                SUPPORT[k] ?? { en: k, ar: k }, lang)}</li>)}
            </ul>
          </>}
        </section>
        <section className={s.section} aria-labelledby="pip-goals">
          <h2 id="pip-goals" className={s.h2}>{pick(W.sectGoals, lang)}</h2>
          {plan.goals.length === 0
            ? <p className={s.muted}>{pick(W.goalNone, lang)}</p>
            : <ul className={s.list}>
              {plan.goals.map((g) => (
                <li key={g.id} className={s.item}>
                  <strong>{g.title}</strong>
                  <span className={s.muted}>{g.measure}</span>
                  <span className={s.muted}>{pick(W.goalDue, lang)}:{" "}
                    {formatDate(g.due, lang)}</span>
                </li>
              ))}
            </ul>}
          {canManage && <>
            <h3 className={s.h2}>{pick(W.goalAdd, lang)}</h3>
            <GoalForm {...ctx} />
          </>}
        </section>
        <section className={s.section} aria-labelledby="pip-reviews">
          <h2 id="pip-reviews" className={s.h2}>
            {pick(W.sectReviews, lang)}</h2>
          <ul className={s.list}>
            {plan.reviews.map((r) => (
              <li key={r.id} className={s.item}>
                <strong>{pick(W.revDue, lang)}: {formatDate(r.due, lang)}
                </strong>
                <span className={s.muted}>{r.heldOn === null
                  ? pick(W.revNotHeld, lang)
                  : `${pick(W.revHeld, lang)}: ${formatDate(r.heldOn,
                    lang)}`}</span>
                {r.note !== "" && <p className={s.text}>{r.note}</p>}
                {canManage && r.heldOn === null && r.due <= asOf &&
                  <ReviewForm {...ctx} reviewId={r.id} />}
              </li>
            ))}
          </ul>
        </section>
        <section className={s.section} aria-labelledby="pip-reply">
          <h2 id="pip-reply" className={s.h2}>
            {pick(W.sectReply, lang)}</h2>
          <p className={s.text}>{plan.ack === null
            ? pick(W.ackWait, lang)
            : fill(pick(W.ackDone, lang), { date: formatDate(plan.ack.on,
              lang) })}</p>
          {canAnswer && plan.ack === null && <div>
            <Button variant="primary" onClick={answer}>
              {pick(W.ackDo, lang)}</Button></div>}
          {plan.reply !== null ? <>
            <p className={s.text}>{plan.reply.text}</p>
            <p className={s.muted}>{fill(pick(W.replyDone, lang), {
              date: formatDate(plan.reply.on, lang) })}</p>
          </> : <p className={s.muted}>{pick(W.replyNone, lang)}</p>}
          {canAnswer && plan.reply === null &&
            <ReplyForm {...ctx} />}
        </section>
        <section className={s.section} aria-labelledby="pip-outcome">
          <h2 id="pip-outcome" className={s.h2}>
            {pick(W.sectOutcome, lang)}</h2>
          {plan.outcome === null ? <>
            <p className={s.muted}>{pick(W.outcomeNone, lang)}</p>
            {canManage && <CloseForm {...ctx} />}
          </> : <>
            <p className={s.state}>{pick(OUTCOME[plan.outcome], lang)}</p>
            <p className={s.text}>{plan.outcomeNote}</p>
          </>}
          {(["manager", "hr"] as const).map((step) => (
            <SignStepRow key={step} plan={plan} step={step}
              who={who} live={live} asOf={asOf} name={(id) =>
                nameOf(data, id, lang)} onSign={() => sign(step)} />
          ))}
        </section>
        <section className={s.section} aria-labelledby="pip-history">
          <h2 id="pip-history" className={s.h2}>
            {pick(W.sectHistory, lang)}</h2>
          <ul className={s.log}>
            {plan.history.map((h, i) => (
              <li key={i}>
                {fill(pick(EVENT[h.kind], lang), { detail:
                  detailText(h, lang) })}
                {", "}{fill(pick(W.by, lang), { name: nameOf(data, h.by,
                  lang), date: formatDate(h.at, lang) })}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** The detail a history line names: a goal's title, a review's date, an
 * outcome's word; empty for the rest. */
function detailText(h: PipHistory, lang: Lang): string {
  if (h.kind === "review") return formatDate(h.detail, lang);
  if (h.kind === "close") return pick(OUTCOME[h.detail as PipOutcome], lang);
  return h.kind === "goal" ? h.detail : "";
}

/** One sign-off step: who signed it, a button when this seat may sign
 * it now, or the reason it cannot yet. */
function SignStepRow(p: { plan: PipPlan; step: SignStep; who: Who;
  live: boolean; asOf: string; name(id: string): string; onSign(): void }) {
  const { lang } = useLocale();
  const label = pick(p.step === "manager" ? W.signManager : W.signHr,
    lang);
  const done = p.plan.signoffs.find((x) => x.step === p.step);
  if (done !== undefined) {
    return <p className={s.state}>{label}: {fill(pick(W.signedOn, lang), {
      name: p.name(done.by), date: formatDate(done.on, lang) })}</p>;
  }
  const block = signBlock(p.plan, p.step, p.who);
  if (p.live && block === null) {
    return <div className={s.row}><span className={s.state}>{label}
    </span><Button variant="primary" onClick={p.onSign}>
      {pick(W.signDo, lang)}</Button></div>;
  }
  const why = !p.live || block === null || block === "not-allowed"
    ? pick(W.signWait, lang) : pick(BLOCK[block], lang);
  return <p className={s.muted}>{label}: {why}</p>;
}
