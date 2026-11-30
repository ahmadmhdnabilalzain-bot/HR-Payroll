import { Suspense, useRef, useState } from "react";
import { waitingCount } from "../demo/approvals";
import { reducedMotion } from "../demo/motion";
import { useDemo } from "../demo/state";
import { formatMonthName, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Spine } from "../ui/Spine";
import { PageHeader } from "../ui/templates/PageHeader";
import { Approvals } from "./Approvals";
import { HomeBoard } from "./board/HomeBoard";
import { ComingUp, Decisions, Fixes } from "./Columns";
import { Departments } from "./Departments";
import { Expiries } from "./Expiries";
import { HeroBar } from "./HeroBar";
import { Inbox } from "./inbox/Inbox";
import { IssueList } from "./IssueList";
import { Kpis } from "./Kpis";
import { MakeUp } from "./MakeUp";
import { NetTrend } from "./NetTrend";
import { usePaySpine } from "./PaySpine";
import { PayRunHero } from "./PayRunHero";
import { PeopleStrip } from "./PeopleStrip";
import { Setup } from "./Setup";
import { usePhone } from "./usePhone";
import { WaitingList } from "./WaitingList";
import nt from "./NetTrend.module.css";
import s from "./HomeHr.module.css";

/**
 * Home for HR and the General manager (LEDGER 24cq, design D): one
 * headline decision, the figure, one ink action, the five-step spine,
 * four facts, what waits for a decision, what to fix and what is
 * coming up. Everything the old Home held is still here, under "All
 * priorities and the rest of Home" (a disclosure that "All N
 * priorities" opens), so no item is lost.
 */
export function HomeHr() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const phone = usePhone();
  const steps = usePaySpine();
  const now = steps.findIndex((x) => x.state === "now");
  const at = now < 0 ? steps.length : now + 1;
  const [all, setAll] = useState(false);
  const rest = useRef<HTMLDetailsElement>(null);
  const waiting = waitingCount(data, state);
  const month = formatMonthName(data.headline().runMonth, lang);
  const openAll = (): void => {
    setAll(true);
    requestAnimationFrame(() => rest.current?.scrollIntoView({
      behavior: reducedMotion() ? "auto" : "smooth", block: "start" }));
  };
  return (
    <div className={s.page}>
      <HeroBar />
      <PageHeader crumbs={[{ label: t("home.crumbHome"),
        href: "#/home" }]} title={t("home.today")}
      state={{ word: t("home.waitingState", { count: waiting }),
        tone: "neutral" }} />
      {/* A role switch starts the hero afresh (the slot keeps no
        height from the form someone else opened). */}
      <PayRunHero key={state.role} />
      <section className={s.spine} aria-labelledby="spine-title">
        <div className={s.spineHead}>
          <h2 id="spine-title" className={s.spineTitle}>
            {t("home.spineTitle", { month })}
          </h2>
          <span className={s.muted}>
            {t("home.spineStep", {
              n: formatNumber(at === 0 ? steps.length : at, lang),
              count: formatNumber(steps.length, lang) })}
          </span>
        </div>
        <Spine steps={steps} label={t("home.progress")} />
      </section>
      {phone && (
        <Suspense fallback={<div className={nt.placeholder} />}>
          <div className={s.trend}><NetTrend /></div>
        </Suspense>
      )}
      <Kpis />
      <div className={s.cols}>
        <Decisions onAll={openAll} />
        <Fixes />
        <ComingUp />
      </div>
      <details ref={rest} id="all-priorities" className={s.rest}
        open={all} onToggle={(e) => setAll(e.currentTarget.open)}>
        <summary className={s.summary}>{t("home.restTitle")}</summary>
        <div className={s.restBody}>
          <HomeBoard />
          {phone && <WaitingList />}
          <PeopleStrip />
          <div className={s.grid}>
            <IssueList />
            <Approvals />
          </div>
          <div className={s.below}>
            <MakeUp />
            <div className={s.side}>
              <Setup />
              <Expiries />
            </div>
          </div>
          <Inbox />
          <Departments />
        </div>
      </details>
    </div>
  );
}
