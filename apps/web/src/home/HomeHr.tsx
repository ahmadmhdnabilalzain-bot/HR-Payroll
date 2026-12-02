import { Suspense, useRef, useState } from "react";
import { waitingRows } from "./waiting";
import { reducedMotion } from "../demo/motion";
import { useDemo } from "../demo/state";
import { formatMonthName, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Spine } from "../ui/Spine";
import { PageHeader } from "../ui/templates/PageHeader";
import { Card } from "../ui/kit";
import { Approvals } from "./Approvals";
import { HomeBoard } from "./board/HomeBoard";
import { useRunApproval } from "../demo/actions";
import { EverydayTiles } from "../ui/EverydayTiles";
import { Decisions, Fixes, TodayDigest } from "./Columns";
import { payStage } from "./payStage";
import { columnOrder, homeMode, type ColumnId } from "./today/mode";
import { ModeLine } from "./today/ModeLine";
import b from "./today/List.module.css";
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
 * Home for HR and the General manager (LEDGER 24cq, design D): the
 * Today board. One headline decision, the figure with its one ink
 * action beside it, the five-step spine, four facts, then the top
 * four waiting for a decision, the top four to fix and the day's
 * digest, in the order the event mode asks for (pay day: what stops
 * pay first). Everything the old Home held is still here, under "All
 * priorities and the rest of Home" (a disclosure that "All N
 * priorities" opens), so no item is lost. Phones read it top-down,
 * with the everyday jobs under the facts.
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
  const waiting = waitingRows(data, state).total;
  const month = formatMonthName(data.headline().runMonth, lang);
  const phase = useRunApproval().phase;
  const mode = homeMode(data.payCalendar(),
    phase === "file" ? payStage(state) : null);
  const openAll = (): void => {
    setAll(true);
    requestAnimationFrame(() => rest.current?.scrollIntoView({
      behavior: reducedMotion() ? "auto" : "smooth", block: "start" }));
  };
  return (
    <div className={s.page}>
      <HeroBar />
      {/* The breadcrumb is a desktop aid: a phone shows the title. */}
      <PageHeader crumbs={phone ? [] : [{ label: t("home.crumbHome"),
        href: "#/home" }]} title={t("home.today")}
      state={{ word: t("home.waitingState", { count: waiting }),
        tone: "neutral" }} />
      {/* A role switch starts the hero afresh (the slot keeps no
        height from the form someone else opened). */}
      <PayRunHero key={state.role} mode={mode} />
      {/* On a phone the everyday jobs sit under the hero, as a 2 by 3
        grid of tiles. */}
      {phone && <EverydayTiles />}
      <Card as="section" labelledBy="spine-title" pad="none"
        className={s.spine}>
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
      </Card>
      {phone && (
        <Suspense fallback={<div className={nt.placeholder} />}>
          <div className={s.trend}><NetTrend /></div>
        </Suspense>
      )}
      <Kpis />
      <div className={b.board}>
        <div className={b.cols}>
          {columnOrder(mode).map((id) => column(id, openAll, mode))}
        </div>
      </div>
      <Card container pad="none">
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
      </Card>
    </div>
  );
}

/** One Today column by id, so the mode can reorder them. */
function column(id: ColumnId, onAll: () => void,
  mode: ReturnType<typeof homeMode>) {
  if (id === "decide") {
    return <Decisions key={id} onAll={onAll} mode={mode} />;
  }
  if (id === "fix") {
    return <Fixes key={id} onAll={onAll} mode={mode} />;
  }
  return <TodayDigest key={id} />;
}
