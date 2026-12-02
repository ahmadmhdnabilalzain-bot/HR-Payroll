import { fils, type Fils } from "@payroll/engine";
import { Suspense, useRef, useState, type ReactNode } from "react";
import { runApprovalId } from "../demo/derive";
import { formatDate, formatTime } from "../i18n/format";
import { decisionTime, demoClockIso, nowMs } from "../payrun/model";
import { hrefOf } from "../demo/route";
import { useHeightTween } from "../ui/heightTween";
import { useRowLink } from "../ui/RowLink";
import { SignStamp } from "../ui/SignStamp";
import { ExplainLink, Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import { formatDayMonth, formatMonthName } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Icon } from "../ui/Icon";
import { Card } from "../ui/kit/Card";
import { NetTrend } from "./NetTrend";
import { useRunApproval } from "../demo/actions";
import type { Issue } from "../demo/data/types";
import { useFirstReveal } from "../ui/firstReveal";
import { RollDigits } from "../ui/RollDigits";
import { CardIban } from "./CardIban";
import { StatusAction, StatusSentence } from "./StatusLead";
import { daysToPay, type HomeMode } from "./today/mode";
import { Provenance } from "./today/Provenance";
import { currentStepHref } from "./StepTracker";
import tl from "./TextLink.module.css";
import { usePhone } from "./usePhone";
import nt from "./NetTrend.module.css";
import s from "./PayRunHero.module.css";

/**
 * The top of Home as one statement (design D). Left: the sentence,
 * ONE figure (net pay) with its ONE action beside it, the line under
 * it (people, pay day, "Why this number") and where the figure comes
 * from; then a slim bar of who is ready against who is held for bank
 * details (with the amount held out of the salary file, which rolls
 * into the file when an IBAN passes) and the pension caveat. Right:
 * net pay June to October and what moved it (NetTrend). In pay day
 * mode the line also says how many days are left.
 */
export function PayRunHero(p: { mode: HomeMode }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const run = useRunDetail();
  const h = data.headline();
  const cal = data.payCalendar();
  const net = run.explain["run:net"];
  const left = daysToPay(cal);
  const [editing, setEditing] = useState<Issue | null>(null);
  // The bank form opens under the figure, in place of the action
  // beside it; the card's height eases as it opens and closes (below),
  // so nothing jumps, and nothing is reserved while it is shut.
  const edit = (i: Issue): void => setEditing(i);
  // Phones: the chart moves below the strip (Home); the short
  // "Waiting for you" list follows the priority board there.
  const phone = usePhone();
  // Once per load: a slow soft light crosses the card and the rails
  // fill; after that the card is simply there.
  const first = useFirstReveal("home-hero");
  const phase = useRunApproval().phase;
  // The card's height eases as the action under it changes (250 ms).
  const card = useRef<HTMLElement>(null);
  useHeightTween(card, `${phase}:${editing?.id ?? ""}`);
  return (
    <section ref={card} className={s.hero} aria-labelledby="run-title"
      data-card=""
      data-hero-first={first}>
      <div className={s.top}>
        <Card pad="lg" container className={s.lead}>
          <StatusSentence />
          <div className={s.netCard}>
            {/* One figure, its one action beside it (Fitts: the button
              sits next to the number it decides), its provenance. */}
            <div className={s.figureRow}>
              <p className={s.figure} data-hero-figure="">
                <Explainable explanation={net}>
                  <RollDigits value={h.netTotalFils} size="hero" />
                </Explainable>
              </p>
              {phase === "file" && <HeroStamp />}
              {editing === null && (
                <div className={s.act}>
                  <StatusAction onIban={edit} />
                </div>
              )}
            </div>
            <p className={s.line}>
              {/* Who is paid and when: the pay run's Pay step. */}
              <a className={tl.link} href={hrefOf("pay-run", "pay")}>
                {t("home.netTo", { count: h.headcount })}</a>
              <span className={s.dot} aria-hidden="true" />
              <a className={tl.link} href={hrefOf("pay-run", "pay")}>
                {t("home.paysOn", { date: formatDayMonth(cal.payday,
                  lang) })}</a>
              {p.mode === "payday" && left > 0 && (
                <span className={s.soon}>
                  {t("home.paysIn", { count: left })}</span>
              )}
              <ExplainLink explanation={net} className={s.why}>
                <Icon name="info" size={16} />
                {t("home.whyNumber")}
              </ExplainLink>
            </p>
            <Provenance verb={p.mode === "audit" ? "checked" : "asOf"}
              source={t("home.srcRun", { month: formatMonthName(h.runMonth,
                lang) })} />
          </div>
          {editing !== null && (
            <div className={s.slot}>
              <CardIban issue={editing} onDone={() => setEditing(null)} />
            </div>
          )}
          <ReadyBar total={h.headcount} file={h.sifTotalFils}
            held={h.heldNetFils} />
          <p className={s.caveat}>{t("home.netNote", {
            count: run.people.filter((x) => x.national).length })}</p>
        </Card>
        {!phone && (
          <Suspense fallback={<div className={nt.placeholder} />}>
            <NetTrend />
          </Suspense>
        )}
      </div>
    </section>
  );
}

/**
 * Who is ready against who is held for bank details, as one slim bar
 * (counts from the run's own blockers), with the amount held out of
 * the salary file beside it.
 */
function ReadyBar(p: { total: number; file: Fils; held: Fils }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const run = useRunApproval();
  const blocked = run.blockedBy.length;
  const ready = p.total - blocked;
  return (
    <Card as="div" container variant="flat" pad="sm"
      className={s.ready}>
      <div className={s.bar} aria-hidden="true">
        <span className={s.barHeld} style={{ "--h":
          p.total === 0 ? 0 : blocked / p.total } as object} />
        <span className={s.barReady} style={{ "--k":
          p.total === 0 ? 1 : ready / p.total } as object} />
      </div>
      <a className={`${s.readyLine} ${tl.link}`}
        href={currentStepHref(data, state)}>
        <span className={s.readyCount}>
          {t("home.readyBar", { ready })}
        </span>
        {blocked > 0 && (
          <span className={s.heldCount}>
            <span className={s.heldDot} aria-hidden="true" />
            {t("home.heldBar", { count: blocked })}
          </span>
        )}
      </a>
      <div className={s.totals}>
        <Total href={hrefOf("pay-run", "pay")} fly>
          <span className={s.k}>{t("home.inFile")}</span>
          <span className={s.v} data-fly-value="">
            <RollDigits value={p.file} size="lg" /></span>
        </Total>
        <Total href={hrefOf("pay-run", "fix")}>
          <span className={s.k}>{t("home.heldOutLabel")}</span>
          <span className={s.v}><HeldOut value={p.held} /></span>
        </Total>
      </div>
    </Card>
  );
}

/** One total under the bar: the whole of it opens where it is made. */
function Total(p: { href: string; fly?: boolean; children: ReactNode }) {
  const link = useRowLink({ href: p.href });
  return (
    <div {...link} className={`${link.className} ${s.total}`}
      data-fly-target={p.fly === true ? "" : undefined}>
      {p.children}
    </div>
  );
}

/**
 * What is held out of the salary file. When the last IBAN passes it
 * goes straight to "None" with a short cross-fade (no roll through
 * 0.00), in a line of the same height, so nothing below moves.
 */
function HeldOut(p: { value: Fils }) {
  const { t } = useLocale();
  const zero = p.value === 0n;
  return (
    <span key={zero ? "none" : "amount"} className={s.held}
      data-zero={zero}>
      {zero ? t("home.heldNone")
        : <RollDigits value={fils(p.value)} size="lg" />}
    </span>
  );
}

/**
 * Once the General manager has signed the run off, the sign-off sits
 * beside the figure as the shared stamp (name, role, when). Signed
 * here a moment ago, it lands (320 ms, 1.08 to 1, the ring 600 ms)
 * before the sentence above changes.
 */
function HeroStamp() {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const detail = useRunDetail();
  const checker = data.employee(data.runPeople().checkerId);
  const id = runApprovalId(data);
  const at = id === null ? null : decisionTime(id);
  const day = data.payCalendar().asOf;
  const when = at === null ? formatDate(day, lang)
    : t("payrun.recordedWhen", { date: formatDate(day, lang),
      time: formatTime(demoClockIso(at, detail.preparedOn,
        detail.preparedAt), lang) });
  return (
    <SignStamp className={s.heroStamp} compact
      label={t("payrun.chainRecorded")}
      name={checker.name[lang]} role={checker.role[lang]} when={when}
      fresh={at !== null && nowMs() - at < 2000} />
  );
}
