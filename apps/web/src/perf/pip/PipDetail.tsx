import { DownloadPdf } from "../../pdf";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Outside } from "../../shell/Outside";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Avatar, Card, SectionHeader, StatusChip, type KitTone }
  from "../../ui/kit";
import { mayAnswer, mayManage, seesPlan, signBlock, type SignStep,
  type Who } from "./rules";
import { CloseForm, GoalForm, ReplyForm, ReviewForm } from "./PipForms";
import { pipStatus, type PipHistory, type PipOutcome, type PipPlan }
  from "./state";
import type { Lang } from "../../i18n/types";
import { pipLetter } from "./pdf";
import s from "./pip.module.css";
import { STATUS_TONE } from "./PipList";
import { nameOf, useWho } from "./view";
import { BLOCK, EVENT, fill, OUTCOME, pick, STATUS, SUPPORT, W } from "./words";

const OUTCOME_TONE: Record<PipOutcome, KitTone> = {
  met: "positive",
  extended: "attention",
  "not-met": "critical",
};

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
  // Which boxes can hold a control for this seat (a box with none is
  // informational, so no control is expected in it).
  const canReview = canManage && plan.reviews.some((r) =>
    r.heldOn === null && r.due <= asOf);
  const canReply = canAnswer && (plan.ack === null || plan.reply === null);
  const canClose = canManage && plan.outcome === null;
  const canSign = live && (["manager", "hr"] as const).some((step) =>
    plan.signoffs.every((x) => x.step !== step) &&
    signBlock(plan, step, who) === null);
  return (
    <div className={t.page}>
      <PageHead title={emp} lede={pick(STATUS[pipStatus(plan)], lang)}
        face={<Avatar id={plan.employeeId} name={emp} size={40} />}
        crumbs={[{ label: pick(W.title, lang),
          href: hrefOf("perf-pip") }]}
        actions={<DownloadPdf doc={() => pipLetter(data, plan, lang)} />} />
      <div className={s.block}>
        {who.role === "employee" && plan.employeeId === who.by &&
          <p className={s.muted}>{pick(W.mine, lang)}</p>}
        <Card as="section" labelledBy="pip-reason" pad="md" informational>
          <SectionHeader id="pip-reason" title={pick(W.sectReason, lang)} />
          <div className={s.stack}>
            <p className={s.text}>{plan.reason}</p>
            <p className={s.muted}>{pick(W.pdfStart, lang)}:{" "}
              {formatDate(plan.startOn, lang)}</p>
            {plan.support.length > 0 && <>
              <SectionHeader level={3} title={pick(W.sectSupport, lang)} />
              <ul className={s.log}>
                {plan.support.map((k) => <li key={k}>{pick(
                  SUPPORT[k] ?? { en: k, ar: k }, lang)}</li>)}
              </ul>
            </>}
          </div>
        </Card>
        <Card as="section" labelledBy="pip-goals" pad="md"
          informational={!canManage}>
          <SectionHeader id="pip-goals" title={pick(W.sectGoals, lang)} />
          <div className={s.stack}>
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
              <SectionHeader level={3} title={pick(W.goalAdd, lang)} />
              <GoalForm {...ctx} />
            </>}
          </div>
        </Card>
        <Card as="section" labelledBy="pip-reviews" pad="md"
          informational={!canReview}>
          <SectionHeader id="pip-reviews" title={pick(W.sectReviews, lang)} />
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
        </Card>
        <Card as="section" labelledBy="pip-reply" pad="md"
          informational={!canReply}>
          <SectionHeader id="pip-reply" title={pick(W.sectReply, lang)} />
          <div className={s.stack}>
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
          </div>
        </Card>
        <Card as="section" labelledBy="pip-outcome" pad="md"
          informational={!(canClose || canSign)}>
          <SectionHeader id="pip-outcome" title={pick(W.sectOutcome, lang)} />
          <div className={s.stack}>
            {plan.outcome === null ? <>
              <p className={s.muted}>{pick(W.outcomeNone, lang)}</p>
              {canManage && <CloseForm {...ctx} />}
            </> : <>
              <div>
                <StatusChip tone={OUTCOME_TONE[plan.outcome]}>
                  {pick(OUTCOME[plan.outcome], lang)}</StatusChip>
              </div>
              <p className={s.text}>{plan.outcomeNote}</p>
            </>}
            {(["manager", "hr"] as const).map((step) => (
              <SignStepRow key={step} plan={plan} step={step}
                who={who} live={live} asOf={asOf} name={(id) =>
                  nameOf(data, id, lang)} onSign={() => sign(step)} />
            ))}
          </div>
        </Card>
        <Card as="section" labelledBy="pip-history" pad="md" informational>
          <SectionHeader id="pip-history" title={pick(W.sectHistory, lang)} />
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
        </Card>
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
