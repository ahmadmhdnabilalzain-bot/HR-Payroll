import { useMemo } from "react";
import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { StatusPill } from "../ui/templates";
import { Money } from "../ui/Money";
import { fxItems, type FxItem } from "./effects";
import type { NextPerson, NextRun, PayFx } from "./engine";
import { loadPayFx, payfxIfLoaded } from "./load";
import { routeCtxOf, routeFx } from "./route";
import { AttendanceRunNote } from "../attpay/RunNote";
import s from "./payfx.module.css";

/**
 * The decisions the next pay run carries, read from the store (24ap):
 * a signed-off expense claim, a booked correction, a loan or advance,
 * a recovered fine. (A bonus is an Other payment, not a payroll, and is
 * not carried: LEDGER 24ba.) The payslips come from the
 * same engine as every other payslip (payfx/engine.ts).
 */
export function useNextRun(): { fx: PayFx | null; items: FxItem[];
  next: NextRun; now: NextRun } {
  // main.tsx loads the engine before the first screen; a test that did
  // not sees an empty next run and starts the load.
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { data, state } = useDemo();
  const all = useMemo(() => fx === null ? [] : fxItems(state, fx.ctx),
    [state.catAsks, state.askMarks, state.payRequests, state.decided,
      state.fineDecisions, state.leaveAdv, state.loanAsk, fx]);
  // The cut-off day (24bk) keeps an entry made on or before it in the
  // run month; with no cut-off day (the default) all go to the next.
  const ctx = routeCtxOf(data, state);
  const split = useMemo(() => routeFx(all, ctx),
    [all, ctx.runMonth, ctx.closed, ctx.cutoffDay]);
  const next = useMemo(() => fx === null ? EMPTY
    : fx.nextRun(split.nextRun), [fx, split]);
  const now = useMemo(() => fx === null || split.thisRun.length === 0
    ? EMPTY : fx.thisRun(split.thisRun), [fx, split]);
  return { fx, items: split.nextRun, next, now };
}

const EMPTY: NextRun = { month: "", people: [], baseNet: fils(0n),
  net: fils(0n), payments: fils(0n), taken: fils(0n) };

function Lines(p: { person: NextPerson; month: string }) {
  const { t } = useLocale();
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
              <StatusPill tone="warn">
                {t("payfx.nextNotPaid", { month: p.month })}</StatusPill>
            </span>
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
  const { next, now } = useNextRun();
  return (
    <>
    <AttendanceRunNote />
    {now.people.length > 0 && <ThisRunPanel now={now} />}
    <div className={s.block} data-testid="next-run">
      <Card as="section" labelledBy="next-run-title" pad="md">
        <SectionHeader level={3} id="next-run-title"
          title={t("payfx.nextTitle", { month: next.month })} />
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
                  <Lines person={p} month={next.month} />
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
      </Card>
    </div>
    </>
  );
}

/** Entries the cut-off day keeps in the run month (24bk). Shown only
 * when a cut-off day is set and an entry was made on or before it. */
function ThisRunPanel(p: { now: NextRun }) {
  const { t, lang } = useLocale();
  const { data } = useDemo();
  return (
    <div className={s.block} data-testid="this-run">
      <Card as="section" labelledBy="this-run-title" pad="md">
        <SectionHeader level={3} id="this-run-title"
          title={t("payfx.thisTitle", { month: p.now.month })} />
        <p className={s.lede}>{t("payfx.thisLede", { month: p.now.month })}
        </p>
        <div className={s.list}>
          {p.now.people.map((x) => (
            <div key={x.employeeId}>
              <div className={s.row}>
                <span className={s.who}>
                  {data.employee(x.employeeId).name[lang]}</span>
                <span />
                <span className={s.end}><Money value={x.net} size="sm"
                  tween={false} /></span>
              </div>
              <Lines person={x} month={p.now.month} />
            </div>
          ))}
        </div>
        <dl className={s.sums}>
          <div>
            <dt>{t("payfx.nextNetBefore", { month: p.now.month })}</dt>
            <dd><Money value={p.now.baseNet} size="md" tween={false} /></dd>
          </div>
          <div>
            <dt>{t("payfx.nextNetAfter", { month: p.now.month })}</dt>
            <dd><Money value={p.now.net} size="md" tween={false} /></dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}

/** On a payslip: what is agreed for this person's next payslip. */
export function NextSlipNote(p: { employeeId: string }) {
  const { t } = useLocale();
  const { next } = useNextRun();
  const mine = next.people.find((x) => x.employeeId === p.employeeId);
  if (mine === undefined) return null;
  return (
    <div className={s.block} data-testid="next-slip">
      <Card as="section" labelledBy="next-slip-title" pad="md">
        <SectionHeader level={3} id="next-slip-title"
          title={t("payfx.nextSlipTitle")} />
        <div className={s.list}>
          <Lines person={mine} month={next.month} />
        </div>
        <dl className={s.sums}>
          <div>
            <dt>{t("payfx.nextSlipNet", { month: next.month })}</dt>
            <dd><Money value={mine.net} size="md" tween={false} /></dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
