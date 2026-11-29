import { use, useMemo } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { fxItems, type FxItem } from "./effects";
import type { NextPerson, NextRun, PayFx } from "./engine";
import { loadPayFx } from "./load";
import s from "./payfx.module.css";

/**
 * The decisions the next pay run carries, read from the store (24ap):
 * a signed-off expense claim, a booked correction, a signed-off bonus,
 * a loan or advance, a recovered fine. The payslips come from the
 * same engine as every other payslip (payfx/engine.ts).
 */
export function useNextRun(): { fx: PayFx; items: FxItem[]; next: NextRun } {
  const fx = use(loadPayFx());
  const { state } = useDemo();
  const items = useMemo(() => fxItems(state, fx.ctx),
    [state.catAsks, state.askMarks, state.payRequests, state.decided,
      state.fineDecisions, state.bonusRuns, fx]);
  const next = useMemo(() => fx.nextRun(items), [fx, items]);
  return { fx, items, next };
}

function Lines(p: { person: NextPerson }) {
  const { t } = useLocale();
  const { next } = useNextRun();
  return (
    <>
      {p.person.lines.map((l) => (
        <div key={l.itemId} className={s.row}>
          <span className={s.what}>{l.label}</span>
          <span className={s.end}><Money value={l.amount} size="sm"
            tween={false} /></span>
          {l.deferred > 0n && (
            <span className={s.note}>{t("payfx.nextDeferred")}{" "}
              <Money value={l.deferred} size="sm" tween={false} />
            </span>
          )}
          {!p.person.paid && (
            <span className={s.note}>
              {t("payfx.nextNotPaid", { month: next.month })}</span>
          )}
        </div>
      ))}
    </>
  );
}

/** The pay run's Review: what is agreed for the next run. */
export function NextRunPanel() {
  const { t, lang } = useLocale();
  const { data } = useDemo();
  const { next } = useNextRun();
  return (
    <section aria-labelledby="next-run-title" className={s.block}
      data-testid="next-run">
      <h3 id="next-run-title" className={s.title}>
        {t("payfx.nextTitle", { month: next.month })}</h3>
      <p className={s.lede}>{t("payfx.nextLede", { month: next.month })}</p>
      {next.people.length === 0 ? (
        <p className={s.empty}>{t("payfx.nextNone")}</p>
      ) : (
        <>
          <div className={s.list}>
            <div className={`${s.row} ${s.head}`} aria-hidden="true">
              <span>{t("payfx.nextPerson")}</span>
              <span>{t("payfx.nextWhat")}</span>
              <span className={s.end}>{t("payfx.nextAmount")}</span>
            </div>
            {next.people.map((p) => (
              <div key={p.employeeId}>
                <div className={s.row}>
                  <span className={s.who}>
                    {data.employee(p.employeeId).name[lang]}</span>
                  <span />
                  <span className={s.end}><Money value={p.net} size="sm"
                    tween={false} /></span>
                </div>
                <Lines person={p} />
              </div>
            ))}
          </div>
          <dl className={s.sums}>
            <div>
              <dt>{t("payfx.nextNetBefore", { month: next.month })}</dt>
              <dd><Money value={next.baseNet} size="md" tween={false} />
              </dd>
            </div>
            <div>
              <dt>{t("payfx.nextPaid")}</dt>
              <dd><Money value={next.payments} size="md" tween={false} />
              </dd>
            </div>
            <div>
              <dt>{t("payfx.nextTaken")}</dt>
              <dd><Money value={next.taken} size="md" tween={false} /></dd>
            </div>
            <div>
              <dt>{t("payfx.nextNetAfter", { month: next.month })}</dt>
              <dd><Money value={next.net} size="md" tween={false} /></dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}

/** On a payslip: what is agreed for this person's next payslip. */
export function NextSlipNote(p: { employeeId: string }) {
  const { t } = useLocale();
  const { next } = useNextRun();
  const mine = next.people.find((x) => x.employeeId === p.employeeId);
  if (mine === undefined) return null;
  return (
    <section aria-labelledby="next-slip-title" className={s.block}
      data-testid="next-slip">
      <h3 id="next-slip-title" className={s.title}>
        {t("payfx.nextSlipTitle")}</h3>
      <div className={s.list}>
        <Lines person={mine} />
      </div>
      <dl className={s.sums}>
        <div>
          <dt>{t("payfx.nextSlipNet", { month: next.month })}</dt>
          <dd><Money value={mine.net} size="md" tween={false} /></dd>
        </div>
      </dl>
    </section>
  );
}
